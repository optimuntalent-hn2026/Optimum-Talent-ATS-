import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { DemoRequestLead, ProvisionedAccount } from '../types/optimum';
import { CORPORATE_CONTACT } from '../data/contactInfo';
import { SocialBrandIcon } from './SocialBrandIcon';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

type GeneralRole = 'company' | 'candidate';
type GateMode = 'login' | 'action' | 'recovery';

export interface PasswordRecoveryPreview {
  toEmail: string;
  subject: string;
  body: string;
  sentAt: string;
}

interface AuthPortalGateProps {
  initialRole: GeneralRole;
  accounts: ProvisionedAccount[];
  onAuthenticated: (account: ProvisionedAccount) => void;
  onGoogleAuthenticated: (firebaseUser: User, role: GeneralRole) => Promise<void>;
  onRegisterCandidate: (payload: {
    fullName: string;
    email: string;
    accessCode: string;
    city: string;
    country: string;
    specialty?: string;
  }) => ProvisionedAccount;
  onSubmitCompanyRequest: (
    lead: Omit<DemoRequestLead, 'id' | 'status' | 'submittedAt'>
  ) => Promise<DemoRequestLead>;
  onRequestPasswordRecovery: (payload: {
    email: string;
    role: GeneralRole;
  }) => Promise<{
    ok: boolean;
    error?: string;
    deliveredExternally?: boolean;
    sandboxPreview?: PasswordRecoveryPreview;
  }>;
  onVerifyPasswordRecovery: (payload: {
    email: string;
    role: GeneralRole;
    code: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onBackToLanding: () => void;
}

const GENERAL_ROLE_META: Record<
  GeneralRole,
  {
    title: string;
    subtitle: string;
    notice: string;
    actionTabLabel: string;
    footerHint: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  company: {
    title: 'Perfil General — Empresas',
    subtitle: 'Portal privado de Optimum Talent ATS+ para empresas autorizadas',
    notice:
      'El alta de perfiles empresariales es autorizada por Optimun Talent. Si ya cuentas con acceso, inicia sesión; si no, solicita tu alta aquí.',
    actionTabLabel: 'Solicitar Alta',
    footerHint: 'Las cuentas de empresas requieren aprobación de Optimun Talent',
    icon: Building2,
  },
  candidate: {
    title: 'Perfil General — Candidatos',
    subtitle: 'Pasaporte profesional, evaluaciones gamificadas y Academia Optimum Talent',
    notice:
      'Inicia sesión con tu cuenta o crea tu propio usuario de candidato en segundos para postularte y completar evaluaciones.',
    actionTabLabel: 'Crear mi Usuario',
    footerHint: 'Registro directo e inmediato disponible para candidatos',
    icon: UserCheck,
  },
};

export const AuthPortalGate: React.FC<AuthPortalGateProps> = ({
  initialRole,
  accounts,
  onAuthenticated,
  onGoogleAuthenticated,
  onRegisterCandidate,
  onSubmitCompanyRequest,
  onRequestPasswordRecovery,
  onVerifyPasswordRecovery,
  onBackToLanding,
}) => {
  const [selectedRole, setSelectedRole] = useState<GeneralRole>(initialRole);
  const [mode, setMode] = useState<GateMode>('login');

  // Login state
  const [email, setEmail] = useState<string>('');
  const [accessCode, setAccessCode] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);

  // Password recovery state
  const [recoveryStep, setRecoveryStep] = useState<1 | 2>(1);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryNewPass, setRecoveryNewPass] = useState('');
  const [recoveryConfirmPass, setRecoveryConfirmPass] = useState('');
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoverySuccess, setRecoverySuccess] = useState<string | null>(null);
  const [recoveryPreview, setRecoveryPreview] = useState<PasswordRecoveryPreview | null>(null);

  // Candidate self-registration state
  const [candName, setCandName] = useState('');
  const [candSpecialty, setCandSpecialty] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candPassword, setCandPassword] = useState('');
  const [candCity, setCandCity] = useState('Tegucigalpa');
  const [candCountry, setCandCountry] = useState('Honduras');

  // Company onboarding request state
  const [reqContactName, setReqContactName] = useState('');
  const [reqCompanyName, setReqCompanyName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqWhatsapp, setReqWhatsapp] = useState('');
  const [reqCountry, setReqCountry] = useState('Honduras');
  const [reqPlan, setReqPlan] = useState<DemoRequestLead['planInterest']>('Plan Profesional');
  const [companyReqSuccess, setCompanyReqSuccess] = useState(false);

  const roleInfo = GENERAL_ROLE_META[selectedRole];
  const RoleIcon = roleInfo.icon;

  const sampleAccount = accounts.find(
    (a) => a.role === selectedRole && a.status === 'Activo'
  );

  const resetMessages = () => {
    setError(null);
    setCompanyReqSuccess(false);
    setRecoverySuccess(null);
  };

  const resetRecoveryFlow = () => {
    setRecoveryStep(1);
    setRecoveryCode('');
    setRecoveryNewPass('');
    setRecoveryConfirmPass('');
    setRecoverySuccess(null);
    setRecoveryPreview(null);
  };

  const handleSelectRole = (role: GeneralRole) => {
    setSelectedRole(role);
    setMode('login');
    setEmail('');
    setAccessCode('');
    resetRecoveryFlow();
    resetMessages();
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const match = accounts.find(
      (a) =>
        a.role === selectedRole &&
        a.email.toLowerCase() === email.trim().toLowerCase() &&
        a.accessCode === accessCode.trim()
    );

    if (!match) {
      setError(
        'Credenciales inválidas para este perfil. Verifica tu correo y código de acceso.'
      );
      return;
    }

    if (match.status === 'Suspendido') {
      setError(
        'Este perfil se encuentra suspendido. Contacta al administrador de Optimum Talent.'
      );
      return;
    }

    if (match.isDemo && match.demoExpiresAt) {
      const todayIso = new Date().toISOString().slice(0, 10);
      if (match.demoExpiresAt < todayIso) {
        setError(
          `Tu demostración empresarial de 5 días expiró el ${match.demoExpiresAt}. Contacta al Usuario Maestro (${CORPORATE_CONTACT.email}) para extenderla o activar tu plan.`
        );
        return;
      }
    }

    setError(null);
    onAuthenticated(match);
  };

  const handleCandidateRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = candEmail.trim().toLowerCase();
    if (!candName.trim() || !normalizedEmail.includes('@') || candPassword.trim().length < 6) {
      setError(
        'Completa tu nombre, un correo válido y una clave de acceso de al menos 6 caracteres.'
      );
      return;
    }

    if (accounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
      setError('Ya existe una cuenta registrada con ese correo electrónico. Inicia sesión con tu clave.');
      return;
    }

    const created = onRegisterCandidate({
      fullName: candName,
      email: candEmail,
      accessCode: candPassword,
      city: candCity,
      country: candCountry,
      specialty: candSpecialty,
    });
    setError(null);
    onAuthenticated(created);
  };

  const handleCompanyRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !reqContactName.trim() ||
      !reqCompanyName.trim() ||
      !reqEmail.includes('@') ||
      !reqWhatsapp.trim()
    ) {
      setError('Completa todos los campos corporativos para enviar la solicitud al Usuario Maestro.');
      return;
    }

    await onSubmitCompanyRequest({
      contactName: reqContactName.trim(),
      companyName: reqCompanyName.trim(),
      email: reqEmail.trim(),
      whatsapp: reqWhatsapp.trim(),
      country: reqCountry,
      planInterest: reqPlan,
      source: 'Portal Empresas',
    });

    setError(null);
    setCompanyReqSuccess(true);
    setReqContactName('');
    setReqCompanyName('');
    setReqEmail('');
    setReqWhatsapp('');
  };

  const handleAutofillDemo = () => {
    if (!sampleAccount) return;
    setEmail(sampleAccount.email);
    setAccessCode(sampleAccount.accessCode);
    setError(null);
  };

  const handleGooglePortalLogin = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await onGoogleAuthenticated(cred.user, selectedRole);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.';
      if (message.includes('aún no tiene un perfil Empresarial')) {
        await signOut(auth).catch(() => {});
      }
      if (!message.includes('popup-closed-by-user')) {
        setError(message);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleRequestRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRecoverySuccess(null);
    setRecoveryLoading(true);
    try {
      const res = await onRequestPasswordRecovery({
        email: recoveryEmail.trim(),
        role: selectedRole,
      });
      if (!res.ok) {
        setError(res.error || 'No se pudo enviar el código de recuperación.');
        return;
      }
      setRecoveryPreview(res.sandboxPreview || null);
      setRecoveryStep(2);
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleVerifyRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (recoveryNewPass.trim().length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (recoveryNewPass.trim() !== recoveryConfirmPass.trim()) {
      setError('Las contraseñas ingresadas no coinciden.');
      return;
    }
    setRecoveryLoading(true);
    try {
      const res = await onVerifyPasswordRecovery({
        email: recoveryEmail.trim(),
        role: selectedRole,
        code: recoveryCode.trim(),
        newPassword: recoveryNewPass.trim(),
      });
      if (!res.ok) {
        setError(res.error || 'No se pudo verificar el código de recuperación.');
        return;
      }
      setRecoverySuccess(
        `Tu contraseña ha sido actualizada correctamente. Se envió correo de confirmación a ${recoveryEmail.trim()}.`
      );
      setEmail(recoveryEmail.trim());
      setAccessCode('');
      setRecoveryPreview(null);
      setRecoveryCode('');
      setRecoveryNewPass('');
      setRecoveryConfirmPass('');
    } finally {
      setRecoveryLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-[960px] w-full mx-auto">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#0C336B] hover:text-[#0F7E8E]"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a Página Principal
        </button>
      </div>

      <div className="max-w-[960px] w-full mx-auto my-8 bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Strictly General Profiles Only (Empresas & Candidatos) */}
        <div className="lg:col-span-5 bg-[#0C336B] text-white p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white p-1 shrink-0">
                <img
                  src="/assets/aistudio/Logo_OT_2026_render_28ef03ec.png"
                  alt="Optimum Talent ATS+"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="font-display font-bold text-base">Optimum Talent ATS+</div>
                <div className="text-[11px] text-[#EAB021]">Acceso General de Clientes y Talento</div>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Selecciona tu portal correspondiente. Las cuentas de Empresas requieren habilitación del
              Usuario Maestro; los Candidatos pueden crear su propio usuario directamente.
            </p>

            <div className="space-y-3 pt-2">
              {(['company', 'candidate'] as GeneralRole[]).map((role) => {
                const meta = GENERAL_ROLE_META[role];
                const Icon = meta.icon;
                const active = selectedRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleSelectRole(role)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start gap-3 ${
                      active
                        ? 'bg-[#0F7E8E] border-[#0F7E8E] text-white'
                        : 'bg-[#103B78] border-[#1B4C93] text-slate-200 hover:bg-[#15458B]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${active ? 'text-[#EAB021]' : 'text-slate-300'}`} />
                    <div>
                      <div className="text-xs font-bold">{meta.title}</div>
                      <div className="text-[11px] opacity-85 mt-0.5 leading-snug">{meta.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#1B4C93] text-[11px] text-slate-300 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-[#EAB021] shrink-0" />
            <span>{roleInfo.footerHint}</span>
          </div>
        </div>

        {/* Right: Login / Registration / Company Onboarding Request */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-5">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F7E8E]">
              <RoleIcon className="w-4 h-4" />
              {roleInfo.title}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#0C336B] mt-1">
              {mode === 'login'
                ? 'Iniciar Sesión en Portal General'
                : mode === 'recovery'
                  ? 'Recuperar Contraseña de Acceso'
                  : selectedRole === 'candidate'
                    ? 'Crear Mi Usuario de Candidato'
                    : 'Solicitar Alta Empresarial'}
            </h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {mode === 'recovery'
                ? 'Ingresa el correo electrónico asociado a tu perfil para recibir un código temporal de verificación de 6 dígitos.'
                : roleInfo.notice}
            </p>
          </div>

          {/* Mode switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                resetMessages();
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#0C336B] shadow-sm'
                  : 'text-slate-600 hover:text-[#0C336B]'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('action');
                resetMessages();
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                mode === 'action'
                  ? 'bg-[#0C336B] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0C336B]'
              }`}
            >
              {selectedRole === 'candidate' ? (
                <UserPlus className="w-3.5 h-3.5" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {roleInfo.actionTabLabel}
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {companyReqSuccess && selectedRole === 'company' && mode === 'action' && (
            <div className="p-4 rounded-lg bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Solicitud enviada al Usuario Maestro</div>
                <div>
                  El administrador maestro de Optimum Talent revisará tu solicitud y generará las
                  credenciales de acceso para tu empresa.
                </div>
              </div>
            </div>
          )}

          {mode === 'login' ? (
            <>
              <button
                type="button"
                disabled={googleLoading}
                onClick={handleGooglePortalLogin}
                className="w-full py-2.5 px-4 rounded-lg bg-white border border-slate-300 text-[#0C336B] text-sm font-semibold hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-2.5 disabled:opacity-60"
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
                  ? 'Autenticando con Firebase...'
                  : `Continuar con Google (${selectedRole === 'company' ? 'Empresas' : 'Candidatos'})`}
              </button>

              <div className="relative flex items-center">
                <div className="flex-grow border-t border-slate-200" />
                <span className="shrink mx-3 text-[11px] font-medium text-slate-400">
                  o ingresa con correo y código
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Correo Electrónico Registrado
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder={sampleAccount?.email || 'usuario@dominio.hn'}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Código / Clave de Acceso
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        resetRecoveryFlow();
                        setRecoveryEmail(email.trim());
                        resetMessages();
                        setMode('recovery');
                      }}
                      className="text-xs font-semibold text-[#0F7E8E] hover:text-[#0C336B] hover:underline"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                  <input
                    type="password"
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    required
                    placeholder="Ingresa la clave asignada"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-lg bg-[#0C336B] text-white text-sm font-semibold hover:bg-[#0F7E8E] transition-colors"
                >
                  Ingresar a {roleInfo.title}
                </button>
              </form>

              {sampleAccount && (
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs">
                    <div className="font-semibold text-[#0C336B] flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#EAB021]" />
                      Cuenta Demo Habilitada ({sampleAccount.organization})
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 mt-1">
                      {sampleAccount.email} · Clave: {sampleAccount.accessCode}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutofillDemo}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0C336B] bg-white border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    Autocompletar
                  </button>
                </div>
              )}
            </>
          ) : mode === 'recovery' ? (
            <div className="space-y-4 text-xs">
              {recoverySuccess ? (
                <div className="p-4 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-[#15803D] space-y-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">Contraseña Restablecida con Éxito</div>
                      <div className="mt-1 leading-relaxed">{recoverySuccess}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      resetRecoveryFlow();
                      resetMessages();
                      setMode('login');
                    }}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors"
                  >
                    Volver a Iniciar Sesión
                  </button>
                </div>
              ) : recoveryStep === 1 ? (
                <form onSubmit={handleRequestRecoverySubmit} className="space-y-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Correo Electrónico Asociado ({selectedRole === 'company' ? 'Empresas' : 'Candidatos'})
                    </label>
                    <input
                      type="email"
                      required
                      value={recoveryEmail}
                      onChange={(e) => setRecoveryEmail(e.target.value)}
                      placeholder="tu.correo@dominio.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="submit"
                      disabled={recoveryLoading}
                      className="flex-1 py-2.5 px-4 rounded-lg bg-[#0C336B] text-white text-sm font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      <Mail className="w-4 h-4 text-[#EAB021]" />
                      {recoveryLoading ? 'Enviando código...' : 'Enviar Código de Recuperación'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetRecoveryFlow();
                        resetMessages();
                        setMode('login');
                      }}
                      className="py-2.5 px-4 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleVerifyRecoverySubmit} className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-[#15803D] flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">Código enviado a {recoveryEmail}</div>
                      <div className="mt-0.5">
                        Revisa tu bandeja de entrada e ingresa el código de 6 dígitos junto con tu nueva contraseña (expira en 15 min).
                      </div>
                    </div>
                  </div>

                  {recoveryPreview && (
                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1.5">
                      <div className="text-[11px] font-bold text-[#0C336B] flex items-center justify-between">
                        <span>Vista Previa del Correo Enviado</span>
                        <span className="font-mono text-slate-400">{recoveryPreview.sentAt}</span>
                      </div>
                      <div className="text-[11px] text-slate-600 whitespace-pre-line font-mono bg-white p-2.5 rounded border border-slate-200">
                        {recoveryPreview.body}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Código de Verificación (6 dígitos)
                      </label>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        maxLength={6}
                        value={recoveryCode}
                        onChange={(e) => setRecoveryCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nueva Contraseña (mín. 6 caracteres)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={recoveryNewPass}
                        onChange={(e) => setRecoveryNewPass(e.target.value)}
                        placeholder="Nueva contraseña"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Confirmar Contraseña
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={recoveryConfirmPass}
                        onChange={(e) => setRecoveryConfirmPass(e.target.value)}
                        placeholder="Repite la contraseña"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="submit"
                      disabled={recoveryLoading}
                      className="flex-1 py-2.5 px-4 rounded-lg bg-[#0F7E8E] text-white text-sm font-semibold hover:bg-[#0C336B] transition-colors disabled:opacity-60"
                    >
                      {recoveryLoading ? 'Verificando...' : 'Verificar y Guardar Nueva Contraseña'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryStep(1);
                        setError(null);
                      }}
                      className="py-2.5 px-4 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                    >
                      Reenviar Código
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : selectedRole === 'candidate' ? (
            <form onSubmit={handleCandidateRegister} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nombre Completo
                  </label>
                  <input
                    type="text"
                    required
                    value={candName}
                    onChange={(e) => setCandName(e.target.value)}
                    placeholder="Ej. Andrea Mejía"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Especialidad / Área
                  </label>
                  <input
                    type="text"
                    value={candSpecialty}
                    onChange={(e) => setCandSpecialty(e.target.value)}
                    placeholder="Ej. Analista Financiero"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    required
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                    placeholder="tu.nombre@correo.com"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Crea tu Clave (mín. 6 caracteres)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={candPassword}
                    onChange={(e) => setCandPassword(e.target.value)}
                    placeholder="Define tu contraseña"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={candCity}
                    onChange={(e) => setCandCity(e.target.value)}
                    placeholder="Tegucigalpa"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">País</label>
                  <select
                    value={candCountry}
                    onChange={(e) => setCandCountry(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
                  >
                    <option>Honduras</option>
                    <option>Guatemala</option>
                    <option>El Salvador</option>
                    <option>Costa Rica</option>
                    <option>Panamá</option>
                    <option>Nicaragua</option>
                  </select>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#0F7E8E] shrink-0" />
                <span>
                  Enviaremos automáticamente un correo de confirmación de alta al correo electrónico que registres.
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-lg bg-[#0F7E8E] text-white text-sm font-semibold hover:bg-[#0C336B] transition-colors inline-flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                Crear mi Usuario y Entrar al Portal
              </button>
            </form>
          ) : (
            <form onSubmit={handleCompanyRequestSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Responsable de RRHH
                  </label>
                  <input
                    type="text"
                    required
                    value={reqContactName}
                    onChange={(e) => setReqContactName(e.target.value)}
                    placeholder="Ej. María Fernanda Paz"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nombre de la Empresa
                  </label>
                  <input
                    type="text"
                    required
                    value={reqCompanyName}
                    onChange={(e) => setReqCompanyName(e.target.value)}
                    placeholder="Ej. Grupo Financiero Centro"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Correo Corporativo
                  </label>
                  <input
                    type="email"
                    required
                    value={reqEmail}
                    onChange={(e) => setReqEmail(e.target.value)}
                    placeholder="talento@empresa.hn"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={reqWhatsapp}
                    onChange={(e) => setReqWhatsapp(e.target.value)}
                    placeholder="+504 9900-0000"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">País</label>
                  <select
                    value={reqCountry}
                    onChange={(e) => setReqCountry(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
                  >
                    <option>Honduras</option>
                    <option>Guatemala</option>
                    <option>El Salvador</option>
                    <option>Costa Rica</option>
                    <option>Panamá</option>
                    <option>Nicaragua</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Plan Solicitado
                  </label>
                  <select
                    value={reqPlan}
                    onChange={(e) =>
                      setReqPlan(e.target.value as DemoRequestLead['planInterest'])
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
                  >
                    <option value="Plan Básico">Plan Básico</option>
                    <option value="Plan Profesional">Plan Profesional</option>
                    <option value="Plan Enterprise">Plan Enterprise</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-lg bg-[#0C336B] text-white text-sm font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4 text-[#EAB021]" />
                Enviar Solicitud de Alta al Usuario Maestro
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="max-w-[960px] w-full mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 pt-2">
        <div>
          Optimum Talent ATS+ · {CORPORATE_CONTACT.location} ·{' '}
          <a
            href={`mailto:${CORPORATE_CONTACT.email}`}
            className="text-[#0C336B] hover:underline"
          >
            {CORPORATE_CONTACT.email}
          </a>{' '}
          ·{' '}
          <a href={CORPORATE_CONTACT.phones[0].href} className="hover:text-[#0C336B]">
            {CORPORATE_CONTACT.phones[0].display}
          </a>{' '}
          /{' '}
          <a href={CORPORATE_CONTACT.phones[1].href} className="hover:text-[#0C336B]">
            {CORPORATE_CONTACT.phones[1].display}
          </a>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {CORPORATE_CONTACT.socialLinks.map((social) => (
            <a
              key={social.id}
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              title={social.label}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-slate-200 text-[#0C336B] hover:border-[#0F7E8E]"
            >
              <SocialBrandIcon id={social.id} className="w-3.5 h-3.5" />
              <span>{social.label}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
