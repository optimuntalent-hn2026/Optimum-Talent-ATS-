import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mammoth from 'mammoth';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;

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

  app.post('/api/applications/rejection-email', (req, res) => {
    const {
      candidateName,
      candidateEmail,
      jobTitle,
      companyName,
      sentBy,
      matchPercentage,
      autoRejected,
    } = req.body as {
      candidateName?: string;
      candidateEmail?: string;
      jobTitle?: string;
      companyName?: string;
      sentBy?: string;
      matchPercentage?: number;
      autoRejected?: boolean;
    };

    if (!candidateEmail || !jobTitle) {
      res.status(400).json({ error: 'Faltan datos del candidato o la vacante para enviar el correo.' });
      return;
    }

    const toName = (candidateName || 'Candidato/a').trim();
    const company = (companyName || 'Optimum Talent').trim();
    const subject = `Agradecimiento y actualización sobre tu postulación: ${jobTitle} — ${company}`;
    const thresholdNote =
      autoRejected && typeof matchPercentage === 'number'
        ? `Tras la evaluación automática de requisitos en plataforma, tu perfil obtuvo un ${matchPercentage}% de coincidencia frente al mínimo requerido del 70% para avanzar a la siguiente etapa.\n\n`
        : '';

    const body =
      `Estimado/a ${toName},\n\n` +
      `Te agradecemos sinceramente por haber participado en el proceso de selección para la plaza de "${jobTitle}" en ${company}.\n\n` +
      `Queremos informarte que, en esta ocasión, ${thresholdNote ? '' : 'tras analizar las postulaciones recibidas, '}no quedaste seleccionado/a para dicha vacante.\n\n` +
      thresholdNote +
      `Valoramos mucho tu interés y perfil profesional, por lo que te invitamos cordialmente a mantener tu currículum actualizado y seguir aplicando a nuestras próximas plazas vacantes en Optimum Talent ATS+.\n\n` +
      `Atentamente,\n` +
      `Equipo de Atracción de Talento · ${company}\n` +
      `Optimum Talent ATS+`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    console.log(
      `[Optimum Talent Mailer] Correo programado de agradecimiento enviado a ${candidateEmail} (${jobTitle}${autoRejected ? ` · Auto-descarte ${matchPercentage}%` : ''})`
    );

    res.json({
      ok: true,
      emailRecord: {
        toEmail: candidateEmail,
        toName,
        subject,
        body,
        sentAt,
        sentBy: sentBy || (autoRejected ? 'Evaluador Automático Optimum Talent (Regla 70%)' : 'Sistema Optimum Talent'),
      },
    });
  });

  app.post('/api/applications/followup-email', (req, res) => {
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
      `Candidato en Optimum Talent ATS+`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    console.log(
      `[Optimum Talent Mailer] Seguimiento de candidato (${fromName}) enviado a ${publisherEmail} (${recipientRole}) para "${jobTitle}"`
    );

    res.json({
      ok: true,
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

  app.post('/api/applications/advance-notification', (req, res) => {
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
      `Por favor mantente atento/a a tu correo electrónico, WhatsApp y al apartado de Notificaciones en Optimum Talent ATS+ para futuras indicaciones o evaluaciones.\n\n` +
      `Atentamente,\n` +
      `Equipo de Atracción de Talento · ${company}\n` +
      `Optimum Talent ATS+`;

    const whatsappMessage =
      `Hola ${toName} 👋, desde *Optimum Talent ATS+* (${company}) te confirmamos que tu postulación a *${jobTitle}* avanzó a la etapa *${newStage}*${matchText}. Ingresa a tu perfil de candidato en la plataforma para dar seguimiento. ¡Mucho éxito!`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    console.log(
      `[Optimum Talent Notifier] Avance a "${newStage}" enviado a ${toName} vía Plataforma, Correo (${candidateEmail}) y WhatsApp (${phone}) para "${jobTitle}"`
    );

    res.json({
      ok: true,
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

  app.post('/api/demos/request-email', (req, res) => {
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
      `Puedes ingresar al Perfil Maestro para habilitar su acceso Demo de 5 días en 1 clic.\n\n` +
      `Notificación automática de Optimum Talent ATS+`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    console.log(
      `[Optimum Talent Mailer] Solicitud de Demo (${companyName}) registrada y enviada a ${masterTarget} (copia de referencia: ${email})`
    );

    res.json({
      ok: true,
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

  app.post('/api/demos/activate-email', (req, res) => {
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
      `Atentamente,\n` +
      `Optimum Talent ATS+ · ${masterEmail}`;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    console.log(
      `[Optimum Talent Mailer] Demo de 5 días (${companyName}) activada y notificada a ${clientEmail} (CC: ${masterEmail})`
    );

    res.json({
      ok: true,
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
