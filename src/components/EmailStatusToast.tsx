import React from 'react';
import { AlertCircle, MailCheck, X } from 'lucide-react';

export interface EmailStatusNotification {
  id: number;
  type: 'success' | 'error';
  toEmail: string;
  subject: string;
  message: string;
}

interface EmailStatusToastProps {
  notification: EmailStatusNotification | null;
  onDismiss: () => void;
}

export const EmailStatusToast: React.FC<EmailStatusToastProps> = ({
  notification,
  onDismiss,
}) => {
  if (!notification) return null;

  const isSuccess = notification.type === 'success';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] max-w-md w-[calc(100%-2rem)] sm:w-auto no-print"
    >
      <div
        className={`rounded-xl border shadow-lg p-4 flex items-start gap-3 text-xs ${
          isSuccess
            ? 'bg-[#F0FDF4] border-emerald-200 text-[#15803D]'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}
      >
        {isSuccess ? (
          <MailCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#16A34A]" />
        ) : (
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
        )}
        <div className="flex-1 space-y-1 min-w-0">
          <div className="font-bold text-[#0C336B]">
            {isSuccess
              ? 'Correo enviado correctamente'
              : 'No se pudo enviar el correo automático'}
          </div>
          <div className="leading-relaxed break-words">{notification.message}</div>
          <div className="text-[11px] opacity-85 truncate">
            Para: <span className="font-mono">{notification.toEmail}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar notificación de correo"
          className="p-1 rounded-md hover:bg-black/5 text-slate-500 shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
