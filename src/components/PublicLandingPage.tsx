import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  BrainCircuit,
  Check,
  CheckCircle2,
  ExternalLink,
  FileDown,
  GraduationCap,
  Layers,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { CORPORATE_CONTACT } from '../data/contactInfo';
import { SUBSCRIPTION_PLANS } from '../data/optimumData';
import { DemoRequestLead } from '../types/optimum';
import { SocialBrandIcon } from './SocialBrandIcon';

interface PublicLandingPageProps {
  onOpenGeneralLogin: (preselectRole?: 'company' | 'candidate') => void;
  onOpenMasterLogin: () => void;
  onSubmitDemoLead: (
    lead: Omit<DemoRequestLead, 'id' | 'status' | 'submittedAt'>
  ) => Promise<DemoRequestLead>;
}

export const PublicLandingPage: React.FC<PublicLandingPageProps> = ({
  onOpenGeneralLogin,
  onOpenMasterLogin,
  onSubmitDemoLead,
}) => {
  const demoNameInputRef = useRef<HTMLInputElement>(null);
  const [contactName, setContactName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [country, setCountry] = useState('Honduras');
  const [planInterest, setPlanInterest] = useState<DemoRequestLead['planInterest']>('Plan Profesional');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingDemo, setSubmittingDemo] = useState(false);
  const [lastSubmittedLead, setLastSubmittedLead] = useState<DemoRequestLead | null>(null);

  const focusDemoForm = () => {
    setTimeout(() => {
      demoNameInputRef.current?.focus();
    }, 350);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !companyName.trim() || !email.includes('@') || !whatsapp.trim()) {
      setFormError('Completa tu nombre, empresa, correo corporativo válido y WhatsApp de contacto.');
      return;
    }
    setFormError(null);
    setSubmittingDemo(true);
    const createdLead = await onSubmitDemoLead({
      contactName: contactName.trim(),
      companyName: companyName.trim(),
      email: email.trim(),
      whatsapp: whatsapp.trim(),
      country,
      planInterest,
      source: 'Landing Demo',
    });
    setSubmittingDemo(false);
    setLastSubmittedLead(createdLead);
    setContactName('');
    setCompanyName('');
    setEmail('');
    setWhatsapp('');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F172A] flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            className="font-display font-bold text-base sm:text-lg text-[#0C336B] tracking-tight whitespace-nowrap shrink-0"
          >
            Optimum Talent ATS+
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#soluciones"
              className="hover:text-[#0C336B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Soluciones
            </a>
            <a
              href="#planes"
              className="hover:text-[#0C336B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Planes
            </a>
            <a
              href="#demo"
              className="hover:text-[#0C336B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Solicitar Demo
            </a>
            <a
              href="#contacto"
              className="hover:text-[#0C336B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Contacto
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onOpenGeneralLogin('company')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0C336B] rounded-lg hover:bg-[#0F7E8E] transition-colors whitespace-nowrap shrink-0"
            >
              Acceder a Plataforma
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section id="inicio" className="bg-white border-b border-slate-200">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-4">
                <img
                  src="/assets/aistudio/Logo_OT_2026_render_28ef03ec.png"
                  alt="Logo Corporativo Optimum Talent"
                  className="w-16 h-16 rounded-xl object-contain border border-slate-200 bg-white p-1.5 shrink-0"
                />
                <div className="text-xs font-semibold text-[#0F7E8E]">
                  Attraction &amp; Talent Management System · Reclutamiento, Capacitación &amp; Desarrollo
                </div>
              </div>

              <h1 className="font-display font-extrabold text-[#0C336B] text-3xl sm:text-5xl tracking-tight leading-[1.1] [text-wrap:balance]">
                Soluciones de talento humano adaptadas a las necesidades de su empresa
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                Optimum Talent ATS+ impulsa sus procesos de reclutamiento, capacitación y desarrollo con
                tecnología centralizada. Combina captación por diversos medios, evaluaciones, inteligencia
                artificial y cobertura para empresas de Honduras y Centroamérica.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#demo"
                  onClick={focusDemoForm}
                  className="px-6 py-3 text-sm font-semibold text-white bg-[#0C336B] rounded-lg hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  Solicitar Demostración (5 Días)
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => onOpenGeneralLogin('company')}
                  className="px-5 py-3 text-sm font-semibold text-[#0C336B] bg-[#F8FAFC] border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  Ingresar con Perfil Asignado
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#0C336B] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div>
                <div className="text-xs font-medium text-[#EAB021]">
                  Impacto Comprobado en Centroamérica
                </div>
                <h2 className="font-display text-xl font-bold mt-1">
                  Tres entornos separados con gobierno centralizado de accesos
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {[
                  { val: '-54.8%', label: 'Reducción Time-to-Hire (19 días)' },
                  { val: '91.5%', label: 'Retención laboral a 12 meses' },
                  { val: '-42%', label: 'Menor deserción en selección' },
                  { val: '$410', label: 'Cost per Hire optimizado USD' },
                ].map((stat) => (
                  <div key={stat.label} className="p-3.5 rounded-xl bg-[#133D7A] border border-[#1E4F96]">
                    <div className="font-display text-2xl font-bold text-[#EAB021] tabular-nums">
                      {stat.val}
                    </div>
                    <div className="text-xs text-slate-200 mt-1 leading-snug">{stat.label}</div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#1E4F96] space-y-2.5 text-xs text-slate-200">
                <div className="flex items-center justify-between">
                  <span>Perfil Maestro</span>
                  <span className="font-mono text-[#EAB021]">Gobierno Total Optimum Talent</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Perfil General Empresas</span>
                  <span className="font-mono text-emerald-300">ATS+ · Talent Pool · KPIs</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Perfil General Candidatos</span>
                  <span className="font-mono text-sky-300">Pasaporte · Pruebas · Academia</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Solutions Grid */}
        <section id="soluciones" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 space-y-8">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-semibold text-[#0F7E8E]">Arquitectura Funcional</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0C336B] [text-wrap:balance]">
              Tres pilares integrados para reclutar, evaluar y desarrollar talento
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <QrCode className="w-5 h-5 text-[#0F7E8E]" />
                <h3 className="font-display font-bold text-lg text-[#0C336B]">
                  01. Optimum Talent ATS+ &amp; Captación Multicanal
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Publica vacantes en 1 clic en LinkedIn, Computrabajo, Tecoloco y tu portal corporativo.
                Activa códigos QR para sucursales físicas y recibe postulaciones conversacionales por
                WhatsApp Business Bot directamente en tu pipeline Kanban de 6 etapas.
              </p>
              <div className="grid grid-cols-1 gap-2 pt-2 text-xs">
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-[#0C336B]">Multiposting 1-Clic</span>
                  <span className="text-slate-500">Difusión regional</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-[#0C336B]">WhatsApp Bot &amp; QR</span>
                  <span className="text-slate-500">Postulación ágil</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-[#0C336B]">Agenda Teams / Meet</span>
                  <span className="text-slate-500">Sincronización Outlook</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <BrainCircuit className="w-5 h-5 text-[#0C336B]" />
                <h3 className="font-display font-bold text-lg text-[#0C336B]">
                  02. Motor IA Explicable &amp; Talent Pool
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Parsing automático de CVs en menos de 4 segundos, ranking ponderado auditable,
                generación de descripciones de puesto, guías STAR y alertas tempranas de riesgo de rotación.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-5 h-5 text-[#0F7E8E]" />
                <h3 className="font-display font-bold text-lg text-[#0C336B]">
                  03. Academia Optimum Talent (Capacitación &amp; Desarrollo)
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Cierra automáticamente las brechas de competencias detectadas en selección o desempeño
                mediante microlearning de 15 minutos, rutas corporativas, gamificación XP y
                certificaciones digitales verificables con hash SHA-256.
              </p>
            </div>
          </div>
        </section>

        {/* Subscription Plans */}
        <section id="planes" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 space-y-8">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold text-[#0F7E8E]">Licenciamiento SaaS Transparente</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0C336B] mt-1">
              Planes diseñados para el crecimiento empresarial en Centroamérica
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {SUBSCRIPTION_PLANS.map((plan) => {
              const isPro = plan.id === 'profesional';
              return (
                <div
                  key={plan.id}
                  className={`rounded-xl p-6 border flex flex-col justify-between ${
                    isPro
                      ? 'bg-[#0C336B] text-white border-[#0C336B]'
                      : 'bg-white text-slate-900 border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-lg">{plan.name}</h3>
                      {isPro && (
                        <span className="text-[11px] font-mono text-[#EAB021] font-semibold">
                          Recomendado
                        </span>
                      )}
                    </div>
                    <p className={`text-xs mt-1 ${isPro ? 'text-slate-300' : 'text-slate-600'}`}>
                      {plan.audience}
                    </p>
                    <div className="mt-5 pb-5 border-b border-slate-500/20 flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-bold tabular-nums">
                        ${plan.monthlyUsd}
                      </span>
                      <span className={`text-xs ${isPro ? 'text-slate-300' : 'text-slate-500'}`}>
                        USD / mes · hasta {plan.annualDiscountPct}% dto. anual
                      </span>
                    </div>
                    <ul className="mt-4 space-y-2 text-xs">
                      <li className="font-semibold">{plan.activeVacanciesLimit}</li>
                      <li>{plan.assessmentsIncluded}</li>
                      <li>{plan.academySeats}</li>
                      {plan.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href="#demo"
                    onClick={() =>
                      setPlanInterest(plan.name as DemoRequestLead['planInterest'])
                    }
                    className={`mt-6 w-full py-2.5 px-4 rounded-lg text-xs font-semibold text-center transition-colors ${
                      isPro
                        ? 'bg-[#EAB021] text-[#0C336B] hover:bg-amber-400'
                        : 'bg-[#0C336B] text-white hover:bg-[#0F7E8E]'
                    }`}
                  >
                    Solicitar {plan.name}
                  </a>
                </div>
              );
            })}
          </div>
        </section>

        {/* Access Architecture + Lead Capture Form */}
        <section id="demo" className="bg-white border-t border-slate-200 py-14">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div className="text-xs font-semibold text-[#0F7E8E]">
                Activación &amp; Gobierno de Perfiles
              </div>
              <h2 className="font-display text-2xl font-bold text-[#0C336B]">
                Solicita una demostración y habilitación de tu cuenta empresarial
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Para garantizar seguridad bancaria multi-tenant, los accesos para{' '}
                <strong className="text-[#0C336B]">Empresas Clientes</strong> deben ser solicitados
                y aprobados por el <strong className="text-[#0C336B]">Usuario Maestro</strong>, mientras
                que los <strong className="text-[#0C336B]">Candidatos</strong> pueden crear su propio
                usuario directamente en el portal.
              </p>

              <div className="space-y-3 pt-2 text-xs">
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#0C336B] shrink-0" />
                  <div>
                    <div className="font-bold text-[#0C336B]">Perfil Maestro (Solo Empresa Matriz)</div>
                    <div className="text-slate-600 mt-0.5">
                      Aprueba altas de empresas, administra planes y edita o depura perfiles de candidatos.
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-start gap-3">
                  <Layers className="w-5 h-5 text-[#0F7E8E] shrink-0" />
                  <div>
                    <div className="font-bold text-[#0C336B]">Perfil General — Empresas Clientes</div>
                    <div className="text-slate-600 mt-0.5">
                      Acceso bajo solicitud al Usuario Maestro con ATS+, Talent Pool, Evaluaciones Gamificadas y Dashboard CHRO.
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-start gap-3">
                  <Users className="w-5 h-5 text-[#EAB021] shrink-0" />
                  <div>
                    <div className="font-bold text-[#0C336B]">Perfil General — Candidatos</div>
                    <div className="text-slate-600 mt-0.5">
                      Auto-registro directo con pasaporte digital, postulaciones transparentes, retos cognitivos y Academia.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F7E8E] mb-1">
                <MailCheck className="w-4 h-4" />
                Acceso Demo Empresarial por 5 Días
              </div>
              <h3 className="font-display font-bold text-lg text-[#0C336B] mb-1">
                Solicitar Demostración de 5 Días
              </h3>
              <p className="text-xs text-slate-500 mb-6">
                Al enviar tu solicitud, ingresa inmediatamente a la plataforma del Usuario Maestro y se envía aviso automático al correo{' '}
                <strong className="font-mono text-[#0C336B]">{CORPORATE_CONTACT.email}</strong> para activar tu demo de 5 días.
              </p>

              {lastSubmittedLead && (
                <div className="mb-5 p-4 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D] space-y-2">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">
                        Solicitud registrada en plataforma y notificada por correo
                      </div>
                      <div>
                        El Usuario Maestro recibió tu solicitud para{' '}
                        <strong>{lastSubmittedLead.companyName}</strong> dentro del panel de Optimum Talent y en el correo asociado{' '}
                        <span className="font-mono font-semibold">
                          {lastSubmittedLead.notificationEmail?.toEmail || CORPORATE_CONTACT.email}
                        </span>
                        .
                      </div>
                    </div>
                  </div>
                  {lastSubmittedLead.notificationEmail && (
                    <div className="p-3 rounded-lg bg-white border border-emerald-200 text-[11px] text-slate-600 space-y-1">
                      <div className="font-semibold text-[#0C336B] flex flex-wrap justify-between gap-2">
                        <span>Asunto: {lastSubmittedLead.notificationEmail.subject}</span>
                        <span className="font-mono text-slate-400">
                          {lastSubmittedLead.notificationEmail.sentAt}
                        </span>
                      </div>
                      <div className="whitespace-pre-line">
                        {lastSubmittedLead.notificationEmail.body}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {formError && (
                <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nombre Completo</label>
                  <input
                    ref={demoNameInputRef}
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Ej. María Fernanda Paz"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Empresa u Organización</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ej. Grupo Financiero del Sur"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Correo Corporativo</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre@empresa.hn"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Teléfono / WhatsApp</label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+504 9900-0000"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">País</label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white"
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
                  <label className="block font-semibold text-slate-700 mb-1">Plan de Interés</label>
                  <select
                    value={planInterest}
                    onChange={(e) =>
                      setPlanInterest(e.target.value as DemoRequestLead['planInterest'])
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Plan Básico">Plan Básico ($199/mes)</option>
                    <option value="Plan Profesional">Plan Profesional ($499/mes)</option>
                    <option value="Plan Enterprise">Plan Enterprise ($1,290/mes)</option>
                  </select>
                </div>
                <div className="sm:col-span-2 pt-2">
                  <button
                    type="submit"
                    disabled={submittingDemo}
                    className="w-full py-3 px-5 rounded-lg bg-[#0C336B] text-white text-sm font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {submittingDemo ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Registrando en plataforma y enviando correo...
                      </>
                    ) : (
                      <>
                        <MailCheck className="w-4 h-4 text-[#EAB021]" />
                        Solicitar Demostración de 5 Días
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
        {/* Direct Contact & Social Channels Section (from Official Presentation) */}
        <section id="contacto" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Left Corporate Column */}
            <div className="lg:col-span-5 bg-[#0C336B] text-white p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/aistudio/Logo_OT_2026_render_28ef03ec.png"
                    alt="Optimum Talent"
                    className="w-12 h-12 rounded-xl object-contain bg-white p-1"
                  />
                  <span className="text-xs font-semibold text-[#EAB021]">
                    Asesoría Corporativa Directa
                  </span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {CORPORATE_CONTACT.heading}
                </h2>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {CORPORATE_CONTACT.description}
                </p>
              </div>

              <div className="pt-4 border-t border-[#1E4F96] space-y-3 text-xs">
                <div className="font-semibold text-[#EAB021]">
                  {CORPORATE_CONTACT.findUsTitle}
                </div>
                <div className="flex items-center gap-2.5 text-slate-100">
                  <MapPin className="w-4 h-4 text-[#0F7E8E] shrink-0" />
                  <span>{CORPORATE_CONTACT.location}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#0F7E8E] shrink-0" />
                  <a
                    href={`mailto:${CORPORATE_CONTACT.email}`}
                    className="text-white hover:text-[#EAB021] underline underline-offset-2 font-mono"
                  >
                    {CORPORATE_CONTACT.email}
                  </a>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#0F7E8E] shrink-0 mt-0.5" />
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono">
                    <a
                      href={CORPORATE_CONTACT.phones[0].href}
                      className="text-white hover:text-[#EAB021]"
                    >
                      {CORPORATE_CONTACT.phones[0].display}
                    </a>
                    <span className="text-slate-400">/</span>
                    <a
                      href={CORPORATE_CONTACT.phones[1].href}
                      className="text-white hover:text-[#EAB021]"
                    >
                      {CORPORATE_CONTACT.phones[1].display}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Social Channels & Presentation Brochure */}
            <div className="lg:col-span-7 p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#0F7E8E]">
                      {CORPORATE_CONTACT.findUsTitle}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#0C336B]">
                      {CORPORATE_CONTACT.followUsTitle}
                    </h3>
                  </div>
                  <a
                    href={CORPORATE_CONTACT.presentationPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-lg border border-[#0C336B] text-[#0C336B] text-xs font-semibold hover:bg-[#F8FAFC] inline-flex items-center gap-1.5"
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#0F7E8E]" />
                    Ver Presentación de Servicios (PDF)
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {CORPORATE_CONTACT.socialLinks.map((social) => (
                    <a
                      key={social.id}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 hover:border-[#0F7E8E] hover:bg-white transition-colors flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-full text-white flex items-center justify-center shrink-0 ${social.accentBg}`}
                        >
                          <SocialBrandIcon id={social.id} className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-[#0C336B]">
                            {social.label}
                          </div>
                          <div className="text-xs text-slate-600 truncate">{social.handle}</div>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-[#0F7E8E] shrink-0" />
                    </a>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F0FDF4] border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="text-[#15803D]">
                  <strong className="text-[#0C336B]">Atención inmediata por WhatsApp:</strong>{' '}
                  Conversa directamente con un asesor de Optimum Talent en San Pedro Sula y toda Centroamérica.
                </div>
                <a
                  href="https://wa.me/50487901466"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-[#16A34A] text-white font-semibold hover:bg-emerald-700 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <SocialBrandIcon id="whatsapp" className="w-4 h-4" />
                  Escribir por WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0C336B] text-slate-300 border-t border-[#174485]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 space-y-5 text-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/Logo_OT_2026_render_28ef03ec.png"
                alt="Optimum Talent"
                className="w-9 h-9 rounded-lg object-contain bg-white p-1"
              />
              <div>
                <div className="font-display font-bold text-white">Optimum Talent ATS+</div>
                <div>
                  {CORPORATE_CONTACT.location} ·{' '}
                  <a
                    href={`mailto:${CORPORATE_CONTACT.email}`}
                    className="hover:text-white underline underline-offset-2"
                  >
                    {CORPORATE_CONTACT.email}
                  </a>{' '}
                  ·{' '}
                  <a href={CORPORATE_CONTACT.phones[0].href} className="hover:text-white">
                    {CORPORATE_CONTACT.phones[0].display}
                  </a>{' '}
                  /{' '}
                  <a href={CORPORATE_CONTACT.phones[1].href} className="hover:text-white">
                    {CORPORATE_CONTACT.phones[1].display}
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {CORPORATE_CONTACT.socialLinks.map((social) => (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={social.label}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#133D7A] border border-[#1E4F96] text-slate-200 hover:text-white hover:border-[#0F7E8E]"
                >
                  <SocialBrandIcon id={social.id} className="w-3.5 h-3.5" />
                  <span>{social.label}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#174485] flex flex-wrap items-center justify-between gap-4">
            <div className="text-slate-400">
              Tegucigalpa · San Pedro Sula · Guatemala · San José · San Salvador · Panamá
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={CORPORATE_CONTACT.presentationPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-200 hover:text-white inline-flex items-center gap-1"
              >
                <FileDown className="w-3.5 h-3.5 text-[#EAB021]" />
                Presentación PDF
              </a>
              <button
                type="button"
                onClick={() => onOpenGeneralLogin('company')}
                className="text-slate-200 hover:text-white"
              >
                Acceso Empresas
              </button>
              <button
                type="button"
                onClick={() => onOpenGeneralLogin('candidate')}
                className="text-slate-200 hover:text-white"
              >
                Acceso Candidatos
              </button>
              <span className="text-slate-500" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={onOpenMasterLogin}
                className="text-slate-400 hover:text-white inline-flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-[#EAB021]" />
                Administración Interna (Maestro)
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
