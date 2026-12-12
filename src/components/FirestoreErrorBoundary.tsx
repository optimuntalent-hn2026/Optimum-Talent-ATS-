import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { firebaseConfig } from '../firebase';

interface FirestoreErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class FirestoreErrorBoundary extends React.Component<
  { children: React.ReactNode },
  FirestoreErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): FirestoreErrorBoundaryState {
    const raw = error?.message || 'Ocurrió un error inesperado en la plataforma.';
    const isQuota =
      raw.includes('Quota exceeded') || raw.includes('Free daily');
    let friendly = raw;
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed?.error) {
        friendly = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'op'}: ${parsed.path})` : ''}`;
      }
    } catch {
      // keep raw message
    }
    return {
      hasError: true,
      message: friendly,
      isQuotaError: isQuota,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('FirestoreErrorBoundary caught error:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const upgradeUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;

    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3 text-red-700">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <h2 className="font-display text-lg font-bold text-[#0C336B]">
              Error de sincronización con Firebase
            </h2>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {this.state.isQuotaError
              ? 'Se alcanzó el límite diario gratuito de operaciones en Firestore (se restablece a medianoche hora del Pacífico).'
              : 'No se pudo completar la operación en Firestore. Verifica tu sesión de Google o tus permisos de acceso.'}
          </p>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 break-words">
            {this.state.message}
          </div>

          {this.state.isQuotaError && (
            <a
              href={upgradeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-xs font-semibold text-[#0F7E8E] hover:underline"
            >
              Revisar cuota en Firebase Console
            </a>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Recargar Plataforma
            </button>
          </div>
        </div>
      </div>
    );
  }
}
