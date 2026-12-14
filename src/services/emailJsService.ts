import emailjs from '@emailjs/browser';

const EMAILJS_SERVICE_ID =
  (import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined)?.trim() ||
  'service_jn3ty0z';
const EMAILJS_TEMPLATE_ID =
  (import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined)?.trim() ||
  'template_1jo57yf';
const EMAILJS_PUBLIC_KEY =
  (import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined)?.trim() ||
  'obc3VNdGfFgw8pKwb';

export const PLATFORM_URL = 'https://optimum-talent-ats.netlify.app/';

let emailJsInitialized = false;

function ensureEmailJsInitialized() {
  if (!emailJsInitialized && typeof window !== 'undefined') {
    emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
    emailJsInitialized = true;
  }
}

function formatEmailJsError(status: number | undefined, rawText: string): string {
  const lower = rawText.toLowerCase();
  if (status === 404 || lower.includes('no records found')) {
    return (
      `EmailJS rechazó las credenciales (${EMAILJS_SERVICE_ID} / ${EMAILJS_TEMPLATE_ID} / ${EMAILJS_PUBLIC_KEY}): ` +
      `la cuenta de EmailJS indica "No records found". Verifica tu Public Key, Service ID y Template ID activos en tu panel de EmailJS.`
    );
  }
  if (status === 422 || lower.includes('recipients address is empty')) {
    return 'La plantilla de EmailJS requiere configurar el campo "To Email" con {{to_email}} o {{email}}.';
  }
  if (status === 403) {
    return 'EmailJS bloqueó la solicitud por permisos de dominio o API no habilitada para navegador.';
  }
  if (status === 429) {
    return 'Se alcanzó temporalmente el límite de envíos de EmailJS. Intenta de nuevo en unos minutos.';
  }
  return rawText || 'No se pudo completar el envío automático del correo.';
}

export interface EmailJsTemplateParams {
  to_email: string;
  user_name: string;
  subject: string;
  message: string;
}

export interface EmailJsDispatchResult {
  ok: boolean;
  toEmail: string;
  userName: string;
  subject: string;
  error?: string;
}

export async function sendEmailViaEmailJS(
  params: EmailJsTemplateParams
): Promise<EmailJsDispatchResult> {
  const cleanEmail = params.to_email.trim();
  const cleanName = params.user_name.trim() || 'Usuario';
  const cleanSubject = params.subject.trim() || 'Notificación — Optimum Talent ATS+';
  const cleanMessage = params.message.trim();
  const messageWithLink = cleanMessage.includes(PLATFORM_URL)
    ? cleanMessage
    : `${cleanMessage}\n\nIngresa a la plataforma Optimum Talent ATS+: ${PLATFORM_URL}`;

  if (!cleanEmail || !cleanEmail.includes('@')) {
    return {
      ok: false,
      toEmail: cleanEmail,
      userName: cleanName,
      subject: cleanSubject,
      error: 'Dirección de correo electrónico no válida.',
    };
  }

  try {
    ensureEmailJsInitialized();
    const templateParams: Record<string, unknown> = {
      to_email: cleanEmail,
      user_name: cleanName,
      subject: cleanSubject,
      message: messageWithLink,
      email: cleanEmail,
      name: cleanName,
      to_name: cleanName,
      title: cleanSubject,
      reply_to: cleanEmail,
    };

    await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams,
      { publicKey: EMAILJS_PUBLIC_KEY }
    );

    return {
      ok: true,
      toEmail: cleanEmail,
      userName: cleanName,
      subject: cleanSubject,
    };
  } catch (error) {
    const status =
      typeof error === 'object' && error !== null && 'status' in error
        ? Number((error as { status?: unknown }).status)
        : undefined;
    const rawText =
      error instanceof Error
        ? error.message
        : typeof error === 'object' && error !== null && 'text' in error
          ? String((error as { text?: unknown }).text || '')
          : '';

    return {
      ok: false,
      toEmail: cleanEmail,
      userName: cleanName,
      subject: cleanSubject,
      error: formatEmailJsError(status, rawText),
    };
  }
}
