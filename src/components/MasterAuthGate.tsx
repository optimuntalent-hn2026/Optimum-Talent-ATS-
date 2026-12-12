import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, MASTER_ADMIN_EMAIL } from '../firebase';
import { ProvisionedAccount } from '../types/optimum';

interface MasterAuthGateProps {
  accounts: ProvisionedAccount[];
  onAuthenticated: (account: ProvisionedAccount) => void;
  onGoogleAuthenticated: (firebaseUser: User) => Promise<void>;
  onBackToLanding: () => void;
}

export const MasterAuthGate: React.FC<MasterAuthGateProps> = ({
  accounts,
  onAuthenticated,
  onGoogleAuthenticated,
  onBackToLanding,
}) => {
  const [email, setEmail] = useState<string>('');
  const [accessCode, setAccessCode] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);

  const masterAccount = accounts.find(
    (a) => a.role === 'master' && a.status === 'Activo'
  );

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const match = accounts.find(
      (a) =>
        a.role === 'master' &&
        a.email.toLowerCase() === email.trim().toLowerCase() &&
        a.accessCode === accessCode.trim()
    );

    if (!match) {
      setError(
        'Credenciales inválidas. Este acceso es exclusivo para el Administrador Maestro de Optimum Talent.'
      );
      return;
    }

    if (match.status === 'Suspendido') {
      setError('Esta cuenta maestra se encuentra suspendida.');
      return;
    }

    setError(null);
    onAuthenticated(match);
  };

  const handleGoogleMasterLogin = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const signedEmail = (cred.user.email || '').trim().toLowerCase();
      if (signedEmail !== MASTER_ADMIN_EMAIL.toLowerCase()) {
        await signOut(auth);
        setError(
          `Acceso restringido: la cuenta ${cred.user.email || ''} no está autorizada como Usuario Maestro (${MASTER_ADMIN_EMAIL}).`
        );
        return;
      }
      await onGoogleAuthenticated(cred.user);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.';
      if (!message.includes('popup-closed-by-user')) {
        setError(message);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleAutofillMaster = () => {
    if (!masterAccount) return;
    setEmail(masterAccount.email);
    setAccessCode(masterAccount.accessCode);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#08244D] text-white flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-[520px] w-full mx-auto">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al Sitio Público
        </button>
      </div>

      <div className="max-w-[520px] w-full mx-auto my-8 bg-white text-[#0F172A] border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-4 pb-5 border-b border-slate-200">
          <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 p-1 shrink-0">
            <img
              src="/assets/aistudio/Logo_OT_2026_render_28ef03ec.png"
              alt="Optimum Talent"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F7E8E]">
              <ShieldCheck className="w-4 h-4" />
              Consola Administrativa Interna
            </div>
            <h1 className="font-display text-xl font-bold text-[#0C336B]">
              Acceso Exclusivo · Usuario Maestro
            </h1>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Entorno privado reservado únicamente para la empresa propietaria de{' '}
          <strong className="text-[#0C336B]">Optimum Talent ATS+</strong>. Desde aquí se autorizan y
          crean los perfiles de acceso para Empresas Clientes y Candidatos.
        </p>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={googleLoading}
          onClick={handleGoogleMasterLogin}
          className="w-full py-3 px-4 rounded-lg bg-white border border-slate-300 text-[#0C336B] text-sm font-semibold hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-2.5 disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          {googleLoading
            ? 'Conectando con Firebase...'
            : 'Iniciar sesión con Google (Firebase)'}
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200" />
          <span className="shrink mx-3 text-[11px] font-medium text-slate-400">
            o acceso local con clave maestra
          </span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Correo Corporativo Maestro
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="optimuntalent@gmail.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0C336B]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Clave Maestra de Seguridad
            </label>
            <input
              type="password"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              required
              placeholder="Ingresa la clave maestra"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0C336B]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-lg bg-[#0C336B] text-white text-sm font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4 text-[#EAB021]" />
            Ingresar a Consola Maestra
          </button>
        </form>

        {masterAccount && (
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs">
              <div className="font-semibold text-[#0C336B] flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#EAB021]" />
                Acceso Demo Maestro
              </div>
              <div className="font-mono text-[11px] text-slate-600 mt-1">
                {masterAccount.email} · {masterAccount.accessCode}
              </div>
            </div>
            <button
              type="button"
              onClick={handleAutofillMaster}
              className="px-3 py-1.5 text-xs font-semibold text-[#0C336B] bg-white border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              Autocompletar
            </button>
          </div>
        )}
      </div>

      <div className="max-w-[520px] w-full mx-auto text-center text-xs text-slate-400">
        Optimum Talent S.A. · Acceso Maestro Aislado
      </div>
    </div>
  );
};
