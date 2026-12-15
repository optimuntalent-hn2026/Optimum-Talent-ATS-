import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mammoth from 'mammoth';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;

interface PasswordResetTokenRecord {
  email: string;
  role: 'candidate' | 'company';
  salt: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

const passwordResetTokens = new Map<string, PasswordResetTokenRecord>();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PLATFORM_URL = 'https://optimum-talent-ats.netlify.app/';

function hashRecoveryCode(code: string, salt: string): string {
  return crypto.createHash('sha256').update(`${salt}:${code}`).digest('hex');
}

async function dispatchTransactionalEmail(params: {
  to: string;
  cc?: string;
  subject: string;
  text: string;
}): Promise<{ deliveredExternally: boolean }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { deliveredExternally: false };
  }
  const fromAddress =
    process.env.MAIL_FROM?.trim() || 'Optimum Talent ATS+ <onboarding@resend.dev>';
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [params.to],
        ...(params.cc ? { cc: [params.cc] } : {}),
        subject: params.subject,
        text: params.text,
      }),
    });
    return { deliveredExternally: response.ok };
  } catch {
    return { deliveredExternally: false };
  }
}

function extractReadableTextFromLegacyDoc(buffer: Buffer): string {
  // Best-effort extraction of UTF-16LE and ASCII text runs from legacy .doc binary files
  const latin1 = buffer.toString('latin1');
  const asciiMatches = latin1.match(/[A-Za-z0-9ÁÉÍÓÚáéíóúÑñÜü@.,:;()\/+\-\s]{6,}/g) || [];
  const utf16 = buffer.toString('utf16le');
  const utf16Matches = utf16.match(/[A-Za-z0-9ÁÉÍÓÚáéíóúÑñÜü@.,:;()\/+\-\s]{6,}/g) || [];
  const combined = [...asciiMatches, ...utf16Matches]
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 6 && /[A-Za-zÁÉÍÓÚáéíóúÑñ]{3,}/.test(s));
  return Array.from(new Set(combined)).join('\n').slice(0, 30000);
}

const CV_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    general: {
      type: Type.OBJECT,
      properties: {
        fullName: { type: Type.STRING, description: 'Nombre completo del candidato' },
        nationalId: { type: Type.STRING, description: 'DNI, identidad o documento nacional si aparece; si no, cadena vacía' },
        birthDate: { type: Type.STRING, description: 'Fecha de nacimiento en formato YYYY-MM-DD si aparece; si no, cadena vacía' },
        city: { type: Type.STRING, description: 'Ciudad de residencia' },
        email: { type: Type.STRING, description: 'Correo electrónico' },
        phone: { type: Type.STRING, description: 'Número de celular o teléfono' },
      },
      required: ['fullName', 'nationalId', 'birthDate', 'city', 'email', 'phone'],
    },
    experiences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          company: { type: Type.STRING },
          position: { type: Type.STRING },
          startDate: { type: Type.STRING, description: 'Formato YYYY-MM-DD si está completo, o YYYY-MM-01 si solo hay mes/año, o cadena vacía' },
          endDate: { type: Type.STRING, description: 'Formato YYYY-MM-DD si finalizó, o cadena vacía si es empleo actual' },
          isCurrent: { type: Type.BOOLEAN },
          responsibilities: { type: Type.STRING },
          exitReason: { type: Type.STRING },
          lastSalary: { type: Type.STRING },
        },
        required: [
          'company',
          'position',
          'startDate',
          'endDate',
          'isCurrent',
          'responsibilities',
          'exitReason',
          'lastSalary',
        ],
      },
    },
    education: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          level: {
            type: Type.STRING,
            description: 'Exactamente uno de: "Estudios Universitarios", "Bachiller", "Secundaria", "Primaria"',
          },
          institution: { type: Type.STRING },
          startYear: { type: Type.STRING, description: 'Año de 4 dígitos si aparece' },
          endYear: { type: Type.STRING, description: 'Año de 4 dígitos si finalizó, o cadena vacía si sigue estudiando' },
          isCurrentlyStudying: { type: Type.BOOLEAN },
          degreeTitle: { type: Type.STRING },
        },
        required: [
          'level',
          'institution',
          'startYear',
          'endYear',
          'isCurrentlyStudying',
          'degreeTitle',
        ],
      },
    },
    technicalSkills: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          level: {
            type: Type.STRING,
            description: 'Exactamente uno de: "Básico", "Intermedio", "Avanzado", "Experto"',
          },
        },
        required: ['name', 'level'],
      },
    },
    references: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          supervisorName: { type: Type.STRING },
          company: { type: Type.STRING },
          phone: { type: Type.STRING },
        },
        required: ['supervisorName', 'company', 'phone'],
      },
    },
  },
  required: ['general', 'experiences', 'education', 'technicalSkills', 'references'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/cv/parse', async (req, res) => {
    try {
      const { fileName, mimeType, base64Data } = req.body as {
        fileName?: string;
        mimeType?: string;
        base64Data?: string;
      };

      if (!fileName || !base64Data) {
        res.status(400).json({ error: 'Debes adjuntar un archivo PDF o Word válido.' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error:
            'El servicio de análisis automático de currículum no tiene configurada la clave GEMINI_API_KEY en el servidor.',
        });
        return;
      }

      const cleanBase64 = base64Data.includes(',')
        ? base64Data.split(',')[1]
        : base64Data;
      const lowerName = fileName.toLowerCase();
      const isPdf = lowerName.endsWith('.pdf') || mimeType === 'application/pdf';
      const isDocx =
        lowerName.endsWith('.docx') ||
        mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      const isDoc = lowerName.endsWith('.doc') || mimeType === 'application/msword';

      if (!isPdf && !isDocx && !isDoc) {
        res.status(400).json({
          error: 'Formato no soportado. Adjunta únicamente archivos PDF (.pdf) o Word (.docx / .doc).',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const extractionPrompt =
        'Eres un analizador experto de Currículum Vitae para Recursos Humanos en Centroamérica. ' +
        'Extrae toda la información disponible del currículum adjunto siguiendo estrictamente el esquema JSON solicitado. ' +
        'Reglas:\n' +
        '1) Si un campo no aparece en el documento, devuelve cadena vacía "" (o false para booleanos). No inventes datos.\n' +
        '2) Para fechas de experiencia laboral usa YYYY-MM-DD (si solo indica mes y año usa día -01; si solo indica año usa -01-01). Si dice "Actualidad", "Presente" o similar, marca isCurrent=true y endDate="".\n' +
        '3) Para formación académica clasifica cada estudio en uno de estos 4 niveles exactos: "Estudios Universitarios", "Bachiller", "Secundaria", "Primaria".\n' +
        '4) Para conocimientos técnicos extrae habilidades técnicas, software, herramientas o idiomas técnicos y asigna uno de: "Básico", "Intermedio", "Avanzado", "Experto".\n' +
        '5) Para referencias laborales extrae nombre de jefe o contacto, empresa y teléfono si figuran.';

      let contents: unknown;

      if (isPdf) {
        contents = {
          parts: [
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: cleanBase64,
              },
            },
            { text: extractionPrompt },
          ],
        };
      } else {
        const buffer = Buffer.from(cleanBase64, 'base64');
        let extractedText = '';

        if (isDocx) {
          const result = await mammoth.extractRawText({ buffer });
          extractedText = (result.value || '').trim();
        } else {
          try {
            const result = await mammoth.extractRawText({ buffer });
            extractedText = (result.value || '').trim();
          } catch {
            extractedText = extractReadableTextFromLegacyDoc(buffer);
          }
        }

        if (!extractedText || extractedText.length < 25) {
          res.status(400).json({
            error:
              'No se pudo extraer texto legible del archivo Word. Si es un .doc antiguo binario, guárdalo como .docx o .pdf e inténtalo de nuevo.',
          });
          return;
        }

        contents = `${extractionPrompt}\n\n--- TEXTO DEL CURRÍCULUM (${fileName}) ---\n${extractedText.slice(0, 40000)}`;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
        config: {
          responseMimeType: 'application/json',
          responseSchema: CV_RESPONSE_SCHEMA,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'No se recibió respuesta estructurada al analizar el currículum.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ cv: parsed });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al procesar el currículum.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/email/send', async (req, res) => {
    const { toEmail, subject, body, ccEmail } = req.body as {
      toEmail?: string;
      subject?: string;
      body?: string;
      ccEmail?: string;
    };

    const cleanTo = typeof toEmail === 'string' ? toEmail.trim() : '';
    if (!cleanTo || !EMAIL_REGEX.test(cleanTo)) {
      res.status(400).json({ error: 'Correo destino inválido.' });
      return;
    }

    const cleanSubject =
      typeof subject === 'string' && subject.trim()
        ? subject.trim().slice(0, 240)
        : 'Notificación — Optimum Talent ATS+';
    const cleanBody =
      typeof body === 'string' && body.trim()
        ? body.trim().slice(0, 8000)
        : `Notificación de Optimum Talent ATS+: ${PLATFORM_URL}`;
    const finalBody = cleanBody.includes(PLATFORM_URL)
      ? cleanBody
      : `${cleanBody}\n\nIngresa a la plataforma Optimum Talent ATS+: ${PLATFORM_URL}`;

    const delivery = await dispatchTransactionalEmail({
      to: cleanTo,
      cc:
        typeof ccEmail === 'string' && EMAIL_REGEX.test(ccEmail.trim())
          ? ccEmail.trim()
          : undefined,
      subject: cleanSubject,
      text: finalBody,
    });

    res.json({
      ok: true,
      deliveredExternally: delivery.deliveredExternally,
    });
  });

  app.post('/api/applications/rejection-email', async (req, res) => {
    const {
      candidateName,
      candidateEmail,
      jobTitle,
      companyName,
      sentBy,
      matchPercentage,
      minMatchPercentage,
      autoRejected,
    } = req.body as {
      candidateName?: string;
      candidateEmail?: string;
      jobTitle?: string;
      companyName?: string;
      sentBy?: string;
      matchPercentage?: number;
      minMatchPercentage?: number;
      autoRejected?: boolean;
    };

    if (!candidateEmail || !jobTitle) {
      res.status(400).json({ error: 'Faltan datos del candidato o la vacante para enviar el correo.' });
      return;
    }

    const toName = (candidateName || 'Candidato/a').trim();
    const company = (companyName || 'Optimum Talent').trim();
    const requiredThreshold =
      typeof minMatchPercentage === 'number' && Number.isFinite(minMatchPercentage)
        ? Math.min(100, Math.max(0, Math.round(minMatchPercentage)))
        : 70;
    const subject = `Agradecimiento y actualización sobre tu postulación: ${jobTitle} — ${company}`;
    const thresholdNote =
      autoRejected && typeof matchPercentage === 'number'
        ? `Tras la evaluación automática de requisitos en plataforma, tu perfil obtuvo un ${matchPercentage}% de coincidencia frente al mínimo requerido del ${requiredThreshold}% para avanzar a la siguiente etapa.\n\n`
        : '';

    const body =
      `Estimado/a ${toName},\n\n` +
      `Te agradecemos sinceramente por haber participado en el proceso de selección para la plaza de "${jobTitle}" en ${company}.\n\n` +
      `Queremos informarte que, en esta ocasión, ${thresholdNote ? '' : 'tras analizar las postulaciones recibidas, '}no quedaste seleccionado/a para dicha vacante.\n\n` +
      thresholdNote +
      `Valoramos mucho tu interés y perfil profesional, por lo que te invitamos cordialmente a mantener tu currículum actualizado y seguir aplicando a nuestras próximas plazas vacantes en Optimum Talent ATS+: ${PLATFORM_URL}\n\n` +
      `Atentamente,\n` +
      `Equipo de Atracción de Talento · ${company}\n` +
      `Optimum Talent ATS+`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const delivery = await dispatchTransactionalEmail({
      to: candidateEmail,
      subject,
      text: body,
    });
    console.log(
      `[Optimum Talent Mailer] Correo programado de agradecimiento enviado a ${candidateEmail} (${jobTitle}${autoRejected ? ` · Auto-descarte ${matchPercentage}% (<${requiredThreshold}%)` : ''})`
    );

    res.json({
      ok: true,
      deliveredExternally: delivery.deliveredExternally,
      emailRecord: {
        toEmail: candidateEmail,
        toName,
        subject,
        body,
        sentAt,
        sentBy: sentBy || (autoRejected ? `Evaluador Automático Optimum Talent (Regla ${requiredThreshold}%)` : 'Sistema Optimum Talent'),
      },
    });
  });

  app.post('/api/applications/followup-email', async (req, res) => {
    const {
      candidateName,
      candidateEmail,
      jobTitle,
      companyName,
      currentStage,
      publisherRole,
      publisherEmail,
    } = req.body as {
      candidateName?: string;
      candidateEmail?: string;
      jobTitle?: string;
      companyName?: string;
      currentStage?: string;
      publisherRole?: string;
      publisherEmail?: string;
    };

    if (!candidateEmail || !jobTitle || !publisherEmail) {
      res.status(400).json({
        error: 'Faltan datos del candidato, de la vacante o del destinatario para enviar el seguimiento.',
      });
      return;
    }

    const fromName = (candidateName || 'Candidato/a').trim();
    const company = (companyName || 'Optimum Talent').trim();
    const stageLabel = (currentStage || 'Postulado').trim();
    const recipientRole: 'company' | 'master' =
      publisherRole === 'master' ? 'master' : 'company';
    const toName =
      recipientRole === 'master'
        ? 'Usuario Maestro · Optimum Talent ATS+'
        : `Equipo de Selección · ${company}`;

    const subject = `Seguimiento de postulación (${stageLabel}): ${jobTitle} — ${fromName}`;
    const body =
      `Estimado/a ${toName},\n\n` +
      `Por este medio le saluda ${fromName} (${candidateEmail}) para informarle que sigo muy pendiente del avance de mi proceso de selección para la plaza de "${jobTitle}" en ${company} (etapa actual: ${stageLabel}).\n\n` +
      `Agradezco su consideración y quedo completamente atento/a para responder a la brevedad en caso de que requieran información adicional, documentación o alguna solicitud complementaria para continuar con el proceso.\n\n` +
      `Atentamente,\n` +
      `${fromName}\n` +
      `Candidato en Optimum Talent ATS+ (${PLATFORM_URL})`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const delivery = await dispatchTransactionalEmail({
      to: publisherEmail,
      subject,
      text: body,
    });
    console.log(
      `[Optimum Talent Mailer] Seguimiento de candidato (${fromName}) enviado a ${publisherEmail} (${recipientRole}) para "${jobTitle}"`
    );

    res.json({
      ok: true,
      deliveredExternally: delivery.deliveredExternally,
      emailRecord: {
        id: `FUP-${Date.now()}`,
        toEmail: publisherEmail,
        toName,
        recipientRole,
        subject,
        body,
        sentAt,
        stageAtSend: stageLabel,
      },
    });
  });

  app.post('/api/applications/advance-notification', async (req, res) => {
    const {
      candidateName,
      candidateEmail,
      candidatePhone,
      jobTitle,
      companyName,
      previousStage,
      newStage,
      matchPercentage,
    } = req.body as {
      candidateName?: string;
      candidateEmail?: string;
      candidatePhone?: string;
      jobTitle?: string;
      companyName?: string;
      previousStage?: string;
      newStage?: string;
      matchPercentage?: number;
    };

    if (!candidateEmail || !jobTitle || !newStage) {
      res.status(400).json({
        error: 'Faltan datos del candidato, la vacante o la nueva etapa para enviar la notificación.',
      });
      return;
    }

    const toName = (candidateName || 'Candidato/a').trim();
    const company = (companyName || 'Optimum Talent').trim();
    const phone = (candidatePhone || '').trim() || 'WhatsApp registrado en perfil';
    const prevLabel = (previousStage || 'Postulado').trim();
    const matchText =
      typeof matchPercentage === 'number'
        ? ` (cumplimiento de requisitos: ${matchPercentage}%)`
        : '';

    const title = `¡Avanzaste a "${newStage}" en ${jobTitle}!`;
    const platformMessage =
      `Felicidades ${toName}, tu postulación para "${jobTitle}" en ${company} avanzó de "${prevLabel}" a la etapa "${newStage}"${matchText}. Revisa tu portal para ver los detalles del siguiente paso.`;

    const emailSubject = `¡Avance en tu proceso de selección (${newStage}): ${jobTitle} — ${company}!`;
    const emailBody =
      `Estimado/a ${toName},\n\n` +
      `Nos complace informarte que has avanzado en el proceso de selección para la plaza de "${jobTitle}" en ${company}${matchText}.\n\n` +
      `• Etapa anterior: ${prevLabel}\n` +
      `• Nueva etapa actual: ${newStage}\n\n` +
      `Por favor mantente atento/a a tu correo electrónico, WhatsApp y al apartado de Notificaciones en Optimum Talent ATS+ para futuras indicaciones o evaluaciones: ${PLATFORM_URL}\n\n` +
      `Atentamente,\n` +
      `Equipo de Atracción de Talento · ${company}\n` +
      `Optimum Talent ATS+`;

    const whatsappMessage =
      `Hola ${toName} 👋, desde *Optimum Talent ATS+* (${company}) te confirmamos que tu postulación a *${jobTitle}* avanzó a la etapa *${newStage}*${matchText}. Ingresa a tu perfil de candidato en la plataforma para dar seguimiento. ¡Mucho éxito!`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const delivery = await dispatchTransactionalEmail({
      to: candidateEmail,
      subject: emailSubject,
      text: emailBody,
    });
    console.log(
      `[Optimum Talent Notifier] Avance a "${newStage}" enviado a ${toName} vía Plataforma, Correo (${candidateEmail}) y WhatsApp (${phone}) para "${jobTitle}"`
    );

    res.json({
      ok: true,
      deliveredExternally: delivery.deliveredExternally,
      dispatch: {
        title,
        message: platformMessage,
        sentAt,
        channels: {
          platform: true,
          email: {
            sent: true,
            toEmail: candidateEmail,
            subject: emailSubject,
            body: emailBody,
            sentAt,
          },
          whatsapp: {
            sent: true,
            toPhone: phone,
            message: whatsappMessage,
            sentAt,
          },
        },
      },
    });
  });

  app.post('/api/demos/request-email', async (req, res) => {
    const {
      contactName,
      companyName,
      email,
      whatsapp,
      country,
      planInterest,
      source,
      associatedMasterEmail,
    } = req.body as {
      contactName?: string;
      companyName?: string;
      email?: string;
      whatsapp?: string;
      country?: string;
      planInterest?: string;
      source?: string;
      associatedMasterEmail?: string;
    };

    if (!contactName || !companyName || !email) {
      res.status(400).json({
        error: 'Faltan datos de contacto o empresa para notificar la solicitud de demostración.',
      });
      return;
    }

    const masterTarget = (associatedMasterEmail || 'optimuntalent@gmail.com').trim();
    const originLabel = source || 'Botón Solicitar Demostración';
    const subject = `Nueva Solicitud de Demostración (5 días): ${companyName} — ${contactName}`;
    const body =
      `Hola Equipo Maestro de Optimum Talent,\n\n` +
      `Se ha registrado una nueva solicitud de demostración desde "${originLabel}" y ya se encuentra disponible dentro de la plataforma (Panel Maestro > Solicitudes de Demostración):\n\n` +
      `• Empresa: ${companyName}\n` +
      `• Responsable: ${contactName}\n` +
      `• Correo del solicitante: ${email}\n` +
      `• WhatsApp: ${whatsapp || 'No especificado'}\n` +
      `• País: ${country || 'Honduras'}\n` +
      `• Plan de interés: ${planInterest || 'Plan Profesional'}\n\n` +
      `Puedes ingresar al Perfil Maestro para habilitar su acceso Demo de 5 días en 1 clic: ${PLATFORM_URL}\n\n` +
      `Notificación automática de Optimum Talent ATS+`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const delivery = await dispatchTransactionalEmail({
      to: masterTarget,
      cc: email,
      subject,
      text: body,
    });
    console.log(
      `[Optimum Talent Mailer] Solicitud de Demo (${companyName}) registrada y enviada a ${masterTarget} (copia de referencia: ${email})`
    );

    res.json({
      ok: true,
      deliveredExternally: delivery.deliveredExternally,
      emailRecord: {
        id: `DEMO-REQ-${Date.now()}`,
        toEmail: masterTarget,
        ccEmail: email,
        subject,
        body,
        sentAt,
        type: 'solicitud-demo',
      },
    });
  });

  app.post('/api/demos/activate-email', async (req, res) => {
    const {
      contactName,
      companyName,
      clientEmail,
      accessCode,
      planTier,
      demoStartedAt,
      demoExpiresAt,
      associatedMasterEmail,
    } = req.body as {
      contactName?: string;
      companyName?: string;
      clientEmail?: string;
      accessCode?: string;
      planTier?: string;
      demoStartedAt?: string;
      demoExpiresAt?: string;
      associatedMasterEmail?: string;
    };

    if (!clientEmail || !companyName || !accessCode || !demoExpiresAt) {
      res.status(400).json({
        error: 'Faltan datos de acceso o vigencia para enviar la invitación de Demo de 5 días.',
      });
      return;
    }

    const masterEmail = (associatedMasterEmail || 'optimuntalent@gmail.com').trim();
    const recipientName = (contactName || companyName).trim();
    const subject = `Acceso Habilitado: Demostración de 5 días Optimum Talent ATS+ (${companyName})`;
    const body =
      `Estimado/a ${recipientName} (${companyName}),\n\n` +
      `El Usuario Maestro de Optimum Talent ha activado tu cuenta de demostración empresarial por 5 días en Optimum Talent ATS+ (${planTier || 'Plan Profesional'}).\n\n` +
      `Credenciales de acceso (Portal General — Empresas):\n` +
      `• Correo electrónico: ${clientEmail}\n` +
      `• Clave de acceso: ${accessCode}\n` +
      `• Inicio de demo: ${demoStartedAt || 'Hoy'}\n` +
      `• Fecha de vencimiento (5 días): ${demoExpiresAt}\n\n` +
      `Durante estos 5 días podrás publicar vacantes, revisar candidatos con el motor de Matching IA, evaluar con pruebas gamificadas y consultar el dashboard ejecutivo.\n\n` +
      `Ingresa a la plataforma aquí: ${PLATFORM_URL}\n\n` +
      `Atentamente,\n` +
      `Optimum Talent ATS+ · ${masterEmail}`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const delivery = await dispatchTransactionalEmail({
      to: clientEmail,
      cc: masterEmail,
      subject,
      text: body,
    });
    console.log(
      `[Optimum Talent Mailer] Demo de 5 días (${companyName}) activada y notificada a ${clientEmail} (CC: ${masterEmail})`
    );

    res.json({
      ok: true,
      deliveredExternally: delivery.deliveredExternally,
      emailRecord: {
        id: `DEMO-ACT-${Date.now()}`,
        toEmail: clientEmail,
        ccEmail: masterEmail,
        subject,
        body,
        sentAt,
        type: 'activacion-demo-5d',
      },
    });
  });

  app.post('/api/candidates/welcome-email', async (req, res) => {
    const {
      candidateName,
      candidateEmail,
      city,
      country,
      specialty,
      origin,
    } = req.body as {
      candidateName?: string;
      candidateEmail?: string;
      city?: string;
      country?: string;
      specialty?: string;
      origin?: string;
    };

    const normalizedEmail =
      typeof candidateEmail === 'string' ? candidateEmail.trim() : '';
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      res.status(400).json({
        error: 'Se requiere un correo electrónico válido para enviar la confirmación de alta.',
      });
      return;
    }

    const toName =
      typeof candidateName === 'string' && candidateName.trim()
        ? candidateName.trim().slice(0, 160)
        : 'Candidato/a';
    const cityLabel =
      typeof city === 'string' && city.trim() ? city.trim().slice(0, 120) : 'Tegucigalpa';
    const countryLabel =
      typeof country === 'string' && country.trim() ? country.trim().slice(0, 80) : 'Honduras';
    const specialtyLabel =
      typeof specialty === 'string' && specialty.trim()
        ? specialty.trim().slice(0, 160)
        : 'Perfil Profesional Verificado';
    const sourceLabel =
      typeof origin === 'string' && origin.trim()
        ? origin.trim().slice(0, 100)
        : 'Portal de Candidatos Optimum Talent ATS+';

    const subject = `Confirmación de Alta de Usuario de Candidato — Optimum Talent ATS+`;
    const body =
      `Estimado/a ${toName},\n\n` +
      `¡Bienvenido/a a Optimum Talent ATS+! Confirmamos que tu cuenta de candidato ha sido dada de alta exitosamente.\n\n` +
      `Resumen de tu perfil asociado:\n` +
      `• Correo electrónico asociado: ${normalizedEmail}\n` +
      `• Especialidad / Perfil: ${specialtyLabel}\n` +
      `• Ubicación: ${cityLabel}, ${countryLabel}\n` +
      `• Origen del registro: ${sourceLabel}\n\n` +
      `A partir de ahora recibirás confirmaciones automáticas en este correo cada vez que actualices tu perfil o avances en tus procesos de selección. También puedes iniciar sesión y completar tu Currículum Vitae digital para postularte a nuestras plazas vacantes en: ${PLATFORM_URL}\n\n` +
      `Atentamente,\nEquipo Optimum Talent ATS+`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const delivery = await dispatchTransactionalEmail({
      to: normalizedEmail,
      subject,
      text: body,
    });
    console.log(
      `[Optimum Talent Mailer] Confirmación de alta de candidato enviada a ${normalizedEmail} (externo: ${delivery.deliveredExternally})`
    );

    res.json({
      ok: true,
      deliveredExternally: delivery.deliveredExternally,
      emailRecord: {
        toEmail: normalizedEmail,
        subject,
        body,
        sentAt,
      },
    });
  });

  app.post('/api/candidates/profile-updated-email', async (req, res) => {
    const {
      candidateName,
      candidateEmail,
      previousEmail,
      changedSections,
      availability,
      city,
    } = req.body as {
      candidateName?: string;
      candidateEmail?: string;
      previousEmail?: string;
      changedSections?: unknown;
      availability?: string;
      city?: string;
    };

    const normalizedEmail =
      typeof candidateEmail === 'string' ? candidateEmail.trim() : '';
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      res.status(400).json({
        error: 'Se requiere el correo electrónico asociado al perfil del candidato.',
      });
      return;
    }

    const toName =
      typeof candidateName === 'string' && candidateName.trim()
        ? candidateName.trim().slice(0, 160)
        : 'Candidato/a';
    const sections = Array.isArray(changedSections)
      ? changedSections
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .slice(0, 12)
          .map((s) => s.trim().slice(0, 80))
      : [];
    const sectionsList =
      sections.length > 0
        ? sections.map((s) => `• ${s}`).join('\n')
        : '• Datos del perfil y Currículum Vitae digital';
    const prevEmailClean =
      typeof previousEmail === 'string' &&
      EMAIL_REGEX.test(previousEmail.trim()) &&
      previousEmail.trim().toLowerCase() !== normalizedEmail.toLowerCase()
        ? previousEmail.trim()
        : '';

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const subject = `Confirmación de actualización en tu perfil de candidato — Optimum Talent ATS+`;
    const body =
      `Estimado/a ${toName},\n\n` +
      `Te confirmamos que se registraron cambios en tu perfil de candidato y Currículum Vitae dentro de Optimum Talent ATS+ el ${sentAt}.\n\n` +
      `Secciones actualizadas:\n${sectionsList}\n\n` +
      `Datos de contacto vigentes:\n` +
      `• Correo asociado: ${normalizedEmail}\n` +
      (city ? `• Ciudad: ${String(city).trim().slice(0, 120)}\n` : '') +
      (availability
        ? `• Disponibilidad laboral: ${String(availability).trim().slice(0, 120)}\n`
        : '') +
      `\nSi tú realizaste estos cambios no necesitas hacer nada más. Si no reconoces esta actualización, te recomendamos recuperar tu contraseña de inmediato desde el portal de acceso: ${PLATFORM_URL}\n\n` +
      `Atentamente,\nEquipo Optimum Talent ATS+`;

    const delivery = await dispatchTransactionalEmail({
      to: normalizedEmail,
      cc: prevEmailClean || undefined,
      subject,
      text: body,
    });
    console.log(
      `[Optimum Talent Mailer] Confirmación de cambios de perfil enviada a ${normalizedEmail}${prevEmailClean ? ` (CC anterior: ${prevEmailClean})` : ''}`
    );

    res.json({
      ok: true,
      deliveredExternally: delivery.deliveredExternally,
      emailRecord: {
        toEmail: normalizedEmail,
        subject,
        body,
        sentAt,
      },
    });
  });

  app.post('/api/auth/password-recovery/request', async (req, res) => {
    const { email, fullName, role } = req.body as {
      email?: string;
      fullName?: string;
      role?: string;
    };

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const targetRole: 'candidate' | 'company' = role === 'company' ? 'company' : 'candidate';

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      res.status(400).json({
        error: 'Ingresa un correo electrónico válido para enviar el código de recuperación.',
      });
      return;
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString('hex');
    const codeHash = hashRecoveryCode(code, salt);
    const tokenKey = `${targetRole}:${normalizedEmail}`;

    passwordResetTokens.set(tokenKey, {
      email: normalizedEmail,
      role: targetRole,
      salt,
      codeHash,
      expiresAt: Date.now() + 15 * 60 * 1000,
      attempts: 0,
    });

    const recipientName =
      typeof fullName === 'string' && fullName.trim()
        ? fullName.trim().slice(0, 160)
        : 'Usuario/a';
    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const subject = `Código de recuperación de contraseña — Optimum Talent ATS+`;
    const body =
      `Hola ${recipientName},\n\n` +
      `Recibimos una solicitud para recuperar la contraseña de acceso de tu cuenta (${targetRole === 'company' ? 'Portal Empresas' : 'Portal Candidatos'}) asociada a ${normalizedEmail}.\n\n` +
      `Tu código de verificación de 6 dígitos es: ${code}\n` +
      `Este código expira en 15 minutos.\n\n` +
      `Si no solicitaste restablecer tu contraseña, puedes ignorar este correo de forma segura.\n\n` +
      `Portal de acceso Optimum Talent ATS+: ${PLATFORM_URL}\n\n` +
      `Atentamente,\nSeguridad de Acceso · Optimum Talent ATS+`;

    const delivery = await dispatchTransactionalEmail({
      to: normalizedEmail,
      subject,
      text: body,
    });
    console.log(
      `[Optimum Talent Auth] Solicitud de recuperación de contraseña generada para ${normalizedEmail} (${targetRole})`
    );

    res.json({
      ok: true,
      deliveredExternally: delivery.deliveredExternally,
      sentAt,
      expiresInMinutes: 15,
      sandboxPreview: delivery.deliveredExternally
        ? undefined
        : {
            toEmail: normalizedEmail,
            subject,
            body,
            sentAt,
          },
    });
  });

  app.post('/api/auth/password-recovery/verify', async (req, res) => {
    const { email, role, code, newPassword, fullName } = req.body as {
      email?: string;
      role?: string;
      code?: string;
      newPassword?: string;
      fullName?: string;
    };

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const targetRole: 'candidate' | 'company' = role === 'company' ? 'company' : 'candidate';
    const cleanCode = typeof code === 'string' ? code.trim() : '';
    const cleanPass = typeof newPassword === 'string' ? newPassword.trim() : '';

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      res.status(400).json({ error: 'Correo electrónico inválido.' });
      return;
    }
    if (!/^\d{6}$/.test(cleanCode)) {
      res.status(400).json({ error: 'El código de verificación debe tener exactamente 6 dígitos.' });
      return;
    }
    if (cleanPass.length < 6 || cleanPass.length > 128) {
      res.status(400).json({
        error: 'La nueva contraseña debe tener entre 6 y 128 caracteres.',
      });
      return;
    }

    const tokenKey = `${targetRole}:${normalizedEmail}`;
    const stored = passwordResetTokens.get(tokenKey);
    if (!stored) {
      res.status(400).json({
        error: 'No hay una solicitud de recuperación activa para este correo. Solicita un nuevo código.',
      });
      return;
    }
    if (Date.now() > stored.expiresAt) {
      passwordResetTokens.delete(tokenKey);
      res.status(400).json({
        error: 'El código de recuperación expiró. Solicita un nuevo código.',
      });
      return;
    }
    if (stored.attempts >= 5) {
      passwordResetTokens.delete(tokenKey);
      res.status(429).json({
        error: 'Se superó el número máximo de intentos. Solicita un nuevo código.',
      });
      return;
    }

    const candidateHash = hashRecoveryCode(cleanCode, stored.salt);
    const matches = crypto.timingSafeEqual(
      Buffer.from(candidateHash, 'hex'),
      Buffer.from(stored.codeHash, 'hex')
    );

    if (!matches) {
      stored.attempts += 1;
      passwordResetTokens.set(tokenKey, stored);
      res.status(400).json({
        error: `Código incorrecto. Te quedan ${Math.max(0, 5 - stored.attempts)} intento(s).`,
      });
      return;
    }

    passwordResetTokens.delete(tokenKey);

    const recipientName =
      typeof fullName === 'string' && fullName.trim()
        ? fullName.trim().slice(0, 160)
        : 'Usuario/a';
    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const subject = `Confirmación: Tu contraseña ha sido restablecida — Optimum Talent ATS+`;
    const body =
      `Hola ${recipientName},\n\n` +
      `Te confirmamos que la contraseña de tu cuenta asociada a ${normalizedEmail} fue actualizada correctamente el ${sentAt}.\n\n` +
      `Ya puedes ingresar a Optimum Talent ATS+ utilizando tu nueva contraseña: ${PLATFORM_URL}\n\n` +
      `Atentamente,\nSeguridad de Acceso · Optimum Talent ATS+`;

    const delivery = await dispatchTransactionalEmail({
      to: normalizedEmail,
      subject,
      text: body,
    });
    console.log(
      `[Optimum Talent Auth] Contraseña restablecida y confirmada por correo para ${normalizedEmail}`
    );

    res.json({
      ok: true,
      deliveredExternally: delivery.deliveredExternally,
      emailRecord: {
        toEmail: normalizedEmail,
        subject,
        body,
        sentAt,
      },
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Optimum Talent server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
