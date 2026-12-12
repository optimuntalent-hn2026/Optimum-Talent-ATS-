import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  Gamepad2,
  Globe,
  Loader2,
  MailCheck,
  Map,
  MessageSquare,
  Pencil,
  PlayCircle,
  QrCode,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { CANDIDATES_DATA, VACANCIES_DATA } from '../../data/optimumData';
import {
  ApplicationStage,
  AtsStage,
  CandidateCvData,
  CandidateProfile,
  FollowUpEmailRecord,
  JobApplication,
  JobPosting,
  ProfileRole,
} from '../../types/optimum';

type UxSubTab = 'dashboards' | 'navegacion' | 'journey' | 'wireframes';
type DashboardRole = 'reclutador' | 'ejecutivo' | 'candidato';

interface UxUiDashboardsSectionProps {
  profileRole?: ProfileRole;
  accountName?: string;
  accountCountry?: string;
  companyOrganization?: string;
  companyLogoUrl?: string;
  onOpenCompanyEditor?: () => void;
  onOpenCandidateSearch?: () => void;
  candidateCv?: CandidateCvData;
  candidateApplications?: JobApplication[];
  jobPostings?: JobPosting[];
  onSendFollowUp?: (application: JobApplication) => Promise<FollowUpEmailRecord>;
  onOpenCvEditor?: () => void;
  onOpenVacancies?: () => void;
  onOpenNotifications?: () => void;
  unreadNotificationsCount?: number;
}

const CANDIDATE_PROCESS_STAGES: ApplicationStage[] = [
  'Postulado',
  'Filtro IA / Revisión',
  'Evaluación Psicométrica',
  'Entrevista',
  'Oferta',
  'Contratado',
];

const ATS_STAGES: { id: AtsStage; label: string; hint: string }[] = [
  { id: 'Aplicado', label: 'Postulado', hint: 'QR / WA / Portal' },
  { id: 'Filtro IA', label: 'Juego Cognitivo', hint: 'Neurociencia' },
  { id: 'Evaluación', label: 'Psicometría & Técnica', hint: 'DISC / Power BI' },
  { id: 'Entrevista', label: 'Entrevista Asíncrona', hint: 'Video / Panel' },
  { id: 'Oferta', label: 'Terna & Oferta', hint: 'Carta Digital' },
  { id: 'Contratado', label: 'Contratado', hint: 'Academia Onboarding' },
];

const JOURNEY_DATA = {
  candidato: [
    { step: '1. Captación QR / WA', action: 'Escanea código QR en sucursal o escribe al Bot WhatsApp', system: 'Registro conversacional en <90s sin formularios largos' },
    { step: '2. Juegos Cognitivos', action: 'Completa retos gamificados de neurociencia en móvil', system: 'Medición libre de sesgos de atención, lógica y resiliencia' },
    { step: '3. Videoentrevista', action: 'Graba respuestas asíncronas de 90s desde su teléfono', system: 'Transcripción IA y validación automática de idioma' },
    { step: '4. Feedback Transparente', action: 'Recibe reporte personal de fortalezas y brechas', system: 'Invitación automática a rutas en Academia Optimum Talent' },
    { step: '5. Oferta & Onboarding', action: 'Firma carta oferta digital y arranca capacitación', system: 'Transición directa a colaborador activo en ATS+' },
  ],
  reclutador: [
    { step: '1. Multiposting 1-Clic', action: 'Publica en LinkedIn, Computrabajo, Tecoloco y QR', system: 'Sincronización instantánea con sitio de empleo propio' },
    { step: '2. Genoma del Cargo', action: 'Define perfil cognitivo y cultural objetivo', system: 'IA ordena postulantes por Ajuste Predictivo de Desempeño' },
    { step: '3. Invitación Masiva', action: 'Envía pruebas gamificadas por WhatsApp Business', system: 'Reducción del 42% en deserción de candidatos' },
    { step: '4. Terna Finalista', action: 'Compara candidatos contra el Genoma del Puesto', system: 'Agenda automática en Teams / Meet con scorecard' },
  ],
};

export const UxUiDashboardsSection: React.FC<UxUiDashboardsSectionProps> = ({
  profileRole = 'master',
  accountName,
  accountCountry,
  companyOrganization,
  companyLogoUrl,
  onOpenCompanyEditor,
  onOpenCandidateSearch,
  candidateCv,
  candidateApplications = [],
  jobPostings = [],
  onSendFollowUp,
  onOpenCvEditor,
  onOpenVacancies,
  onOpenNotifications,
  unreadNotificationsCount = 0,
}) => {
  const [subTab, setSubTab] = useState<UxSubTab>('dashboards');
  const [roleView, setRoleView] = useState<DashboardRole>(
    profileRole === 'candidate' ? 'candidato' : 'reclutador'
  );
  const [candidates, setCandidates] = useState<CandidateProfile[]>(CANDIDATES_DATA);
  const [selectedVacancyId, setSelectedVacancyId] = useState<string>(VACANCIES_DATA[0].id);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(CANDIDATES_DATA[0].id);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [minFitFilter, setMinFitFilter] = useState<number>(0);
  const [showMultichannelPanel, setShowMultichannelPanel] = useState<boolean>(false);
  const [activeJobBoards, setActiveJobBoards] = useState<Record<string, boolean>>({
    'Portal Optimum': true,
    LinkedIn: true,
    Computrabajo: true,
    Tecoloco: false,
  });
  const [waApplicantName, setWaApplicantName] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [journeyActor, setJourneyActor] = useState<'candidato' | 'reclutador'>('candidato');
  const [sendingFollowUpAppId, setSendingFollowUpAppId] = useState<string | null>(null);
  const [expandedFollowUpAppId, setExpandedFollowUpAppId] = useState<string | null>(null);
  const [followUpFeedback, setFollowUpFeedback] = useState<string | null>(null);

  const selectedVacancy =
    VACANCIES_DATA.find((v) => v.id === selectedVacancyId) || VACANCIES_DATA[0];

  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      if (c.gamifiedCognitive.globalFit < minFitFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!`${c.name} ${c.city} ${c.role} ${c.captureChannel}`.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [candidates, minFitFilter, searchQuery]);

  const inspectedCandidate =
    candidates.find((c) => c.id === selectedCandidateId) || candidates[0];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const moveCandidateStage = (candidateId: string, direction: 1 | -1) => {
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id !== candidateId) return c;
        const idx = ATS_STAGES.findIndex((s) => s.id === c.atsStage);
        const nextIdx = Math.max(0, Math.min(ATS_STAGES.length - 1, idx + direction));
        return { ...c, atsStage: ATS_STAGES[nextIdx].id };
      })
    );
  };

  const handleSimulateWhatsAppApply = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = waApplicantName.trim() || 'Andrea Mejía';
    const newId = `CAN-${Math.floor(1300 + Math.random() * 600)}`;
    const newCandidate: CandidateProfile = {
      ...CANDIDATES_DATA[1],
      id: newId,
      name: cleanName,
      role: selectedVacancy.title,
      city: selectedVacancy.city,
      country: selectedVacancy.country,
      captureChannel: 'WhatsApp Bot',
      atsStage: 'Aplicado',
      gamifiedCognitive: {
        globalFit: 89,
        cognitiveAgility: 88,
        attentionToDetail: 91,
        decisionSpeed: 86,
        stressResilience: 87,
        biasFreePercentile: 90,
      },
    };
    setCandidates((prev) => [newCandidate, ...prev]);
    setSelectedCandidateId(newId);
    setWaApplicantName('');
    showToast(`Postulación recibida vía WhatsApp Bot: ${cleanName} ingresó al ATS+`);
  };

  const baseCandidate = candidates[0];
  const mainCandidate =
    profileRole === 'candidate' && accountName
      ? { ...baseCandidate, name: accountName }
      : baseCandidate;

  return (
    <div className="space-y-6">
      {/* Corporate Identity Banner for Optimum Talent ATS+ / Company Profile */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
            {profileRole === 'company' ? (
              companyLogoUrl ? (
                <img
                  src={companyLogoUrl}
                  alt={`Logo ${companyOrganization || 'Empresa'}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full rounded-lg bg-[#F8FAFC] flex flex-col items-center justify-center text-[#0C336B]">
                  <Building2 className="w-6 h-6 text-[#0F7E8E]" />
                  <span className="text-[9px] font-bold mt-0.5">SIN LOGO</span>
                </div>
              )
            ) : (
              <img
                src="/assets/aistudio/Logo_OT_2026_render_28ef03ec.png"
                alt="Optimum Talent ATS+ Logo"
                className="w-full h-full object-contain"
              />
            )}
          </div>
          <div>
            <div className="text-xs font-semibold text-[#0F7E8E]">
              {profileRole === 'company'
                ? `Perfil Empresarial · ${accountName || 'Equipo de RRHH'}`
                : 'Attraction & Talent Management System · Estilo Neurociencia & IA Predictiva'}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0C336B] tracking-tight">
              {profileRole === 'company'
                ? companyOrganization || 'Portal Corporativo'
                : 'Optimum Talent ATS+'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {profileRole === 'company'
                ? 'Panel corporativo de atracción de talento, evaluación predictiva y gestión de vacantes.'
                : 'Captación multicanal (QR + WhatsApp Bot + Multiposting), pruebas gamificadas sin sesgos y Genoma del Cargo'}
            </p>
          </div>
        </div>

        {profileRole === 'company' && (onOpenCandidateSearch || onOpenCompanyEditor) && (
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-auto">
            {onOpenCandidateSearch && (
              <button
                type="button"
                onClick={onOpenCandidateSearch}
                className="px-4 py-2.5 rounded-lg bg-[#0F7E8E] text-white text-xs font-semibold hover:bg-[#0C336B] transition-colors inline-flex items-center gap-2"
              >
                <Search className="w-3.5 h-3.5 text-[#EAB021]" />
                Buscar Candidatos
              </button>
            )}
            {onOpenCompanyEditor && (
              <button
                type="button"
                onClick={onOpenCompanyEditor}
                className="px-4 py-2.5 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-2"
              >
                <Pencil className="w-3.5 h-3.5 text-[#EAB021]" />
                Editar Perfil, Logo y Contraseña
              </button>
            )}
          </div>
        )}

        {profileRole === 'master' && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto shrink-0">
            {[
              { id: 'dashboards' as UxSubTab, label: 'ATS+ & Dashboards' },
              { id: 'navegacion' as UxSubTab, label: 'Mapa Navegación' },
              { id: 'journey' as UxSubTab, label: 'User Journey' },
              { id: 'wireframes' as UxSubTab, label: 'Wireframes' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  subTab === t.id
                    ? 'bg-[#0C336B] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 1. LIVE INTERACTIVE DASHBOARDS */}
      {subTab === 'dashboards' && (
        <div className="space-y-5">
          {/* Role Switcher Bar */}
          {profileRole !== 'candidate' && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-[#0C336B]">Vista Activa:</span>{' '}
                {profileRole === 'company'
                  ? 'Alterna entre tu consola operativa de Reclutamiento ATS+ y tu tablero Ejecutivo CHRO.'
                  : 'Alterna entre la consola operativa ATS+, la vista ejecutiva CHRO y el portal del candidato.'}
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
                {[
                  { id: 'reclutador' as DashboardRole, label: 'Reclutador ATS+' },
                  { id: 'ejecutivo' as DashboardRole, label: 'Ejecutivo CHRO' },
                  ...(profileRole === 'master'
                    ? [{ id: 'candidato' as DashboardRole, label: 'Portal Candidato' }]
                    : []),
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoleView(r.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      roleView === r.id
                        ? 'bg-[#0F7E8E] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {toastMessage && (
            <div className="bg-[#F0FDF4] border border-emerald-200 text-[#15803D] px-4 py-3 rounded-lg text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* ROLE 1: GENOMAWORK-STYLE RECRUITER ATS+ WORKSPACE */}
          {roleView === 'reclutador' && (
            <div className="space-y-5">
              {/* ATS+ Action & Filter Toolbar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 flex-1">
                    <select
                      value={selectedVacancyId}
                      onChange={(e) => setSelectedVacancyId(e.target.value)}
                      aria-label="Seleccionar vacante activa"
                      className="px-3 py-2 text-xs font-semibold text-[#0C336B] border border-slate-300 rounded-lg bg-[#F8FAFC] min-w-[260px]"
                    >
                      {VACANCIES_DATA.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.title} · {v.city} ({v.applicantsCount} postulantes)
                        </option>
                      ))}
                    </select>

                    <div className="relative flex-1 min-w-[190px] max-w-xs">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar candidato o canal..."
                        className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                      />
                    </div>

                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {[
                        { val: 0, label: 'Todos' },
                        { val: 90, label: 'Fit ≥ 90%' },
                      ].map((f) => (
                        <button
                          key={f.val}
                          type="button"
                          onClick={() => setMinFitFilter(f.val)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                            minFitFilter === f.val ? 'bg-white text-[#0C336B] shadow-sm' : 'text-slate-600'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowMultichannelPanel((v) => !v)}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
                        showMultichannelPanel
                          ? 'bg-[#EAB021] text-[#0C336B] border-[#EAB021]'
                          : 'bg-[#0C336B] text-white border-[#0C336B] hover:bg-[#0F7E8E] hover:border-[#0F7E8E]'
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Captación QR / WhatsApp / Multiposting
                    </button>
                  </div>
                </div>

                {/* Expandable Multichannel & QR / WhatsApp Capture Panel (Genomawork Style) */}
                {showMultichannelPanel && (
                  <div className="pt-4 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-4 p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#0C336B]">
                        <Globe className="w-4 h-4 text-[#0F7E8E]" />
                        Multiposting 1-Clic en Portales
                      </div>
                      <div className="space-y-2 text-xs">
                        {Object.entries(activeJobBoards).map(([board, enabled]) => (
                          <label
                            key={board}
                            className="flex items-center justify-between p-2 rounded bg-white border border-slate-200 cursor-pointer"
                          >
                            <span className="font-medium text-slate-800">{board}</span>
                            <input
                              type="checkbox"
                              checked={enabled}
                              onChange={() =>
                                setActiveJobBoards((prev) => ({ ...prev, [board]: !prev[board] }))
                              }
                              className="accent-[#0F7E8E]"
                            />
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-4 p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center gap-4">
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200 shrink-0">
                        {/* Crisp deterministic SVG QR matrix for branch recruitment */}
                        <svg viewBox="0 0 36 36" className="w-20 h-20 text-[#0C336B]" aria-label="Código QR de postulación">
                          <rect x="2" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                          <rect x="5" y="5" width="4" height="4" fill="currentColor" />
                          <rect x="24" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                          <rect x="27" y="5" width="4" height="4" fill="currentColor" />
                          <rect x="2" y="24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                          <rect x="5" y="27" width="4" height="4" fill="currentColor" />
                          <rect x="15" y="3" width="3" height="3" fill="#0F7E8E" />
                          <rect x="15" y="9" width="6" height="3" fill="currentColor" />
                          <rect x="14" y="15" width="8" height="6" fill="#0F7E8E" />
                          <rect x="3" y="15" width="6" height="3" fill="currentColor" />
                          <rect x="26" y="15" width="7" height="3" fill="currentColor" />
                          <rect x="16" y="25" width="5" height="4" fill="currentColor" />
                          <rect x="24" y="24" width="4" height="4" fill="#EAB021" />
                          <rect x="30" y="29" width="4" height="5" fill="currentColor" />
                        </svg>
                      </div>
                      <div className="space-y-1.5 text-xs">
                        <div className="font-bold text-[#0C336B]">Código QR Sucursales &amp; Ferias</div>
                        <p className="text-slate-600 leading-relaxed">
                          Escaneo móvil directo para captación en tiendas, agencias bancarias y puntos físicos.
                        </p>
                        <div className="font-mono text-[11px] text-[#0F7E8E]">
                          ats.optimumtalent.hn/qr/{selectedVacancy.id}
                        </div>
                      </div>
                    </div>

                    <form
                      onSubmit={handleSimulateWhatsAppApply}
                      className="lg:col-span-4 p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-3"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-[#0C336B]">
                        <MessageSquare className="w-4 h-4 text-[#16A34A]" />
                        Simulador Postulación WhatsApp Bot
                      </div>
                      <p className="text-xs text-slate-600">
                        Ingresa un nombre para simular el ingreso instantáneo de un candidato vía chatbot WhatsApp:
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={waApplicantName}
                          onChange={(e) => setWaApplicantName(e.target.value)}
                          placeholder="Nombre candidato (ej. Andrea Mejía)"
                          className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#16A34A] rounded-lg hover:bg-emerald-700 inline-flex items-center gap-1 shrink-0"
                        >
                          <Send className="w-3 h-3" />
                          Ingresar
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>

              {/* Kanban Pipeline + Candidate Genome Inspector Split */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* 6-Stage Kanban */}
                <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <div className="text-xs font-semibold text-[#0C336B]">
                      Pipeline ATS+ · Haz clic en un candidato para inspeccionar su Genoma Predictivo
                    </div>
                    <div className="font-mono text-xs text-slate-500 tabular-nums">
                      {filteredCandidates.length} candidatos visibles
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {ATS_STAGES.map((stage) => {
                      const stageCandidates = filteredCandidates.filter((c) => c.atsStage === stage.id);
                      return (
                        <div
                          key={stage.id}
                          className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3 flex flex-col min-h-[210px]"
                        >
                          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
                            <div>
                              <div className="text-xs font-bold text-[#0C336B]">{stage.label}</div>
                              <div className="text-[10px] text-slate-500">{stage.hint}</div>
                            </div>
                            <span className="font-mono text-xs font-bold text-[#0F7E8E] tabular-nums">
                              {stageCandidates.length}
                            </span>
                          </div>

                          <div className="space-y-2 flex-1">
                            {stageCandidates.map((c) => {
                              const stageIdx = ATS_STAGES.findIndex((s) => s.id === c.atsStage);
                              const isSelected = c.id === inspectedCandidate.id;
                              return (
                                <div
                                  key={c.id}
                                  onClick={() => setSelectedCandidateId(c.id)}
                                  role="button"
                                  tabIndex={0}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') setSelectedCandidateId(c.id);
                                  }}
                                  className={`bg-white rounded-lg p-2.5 border transition-colors cursor-pointer space-y-2 ${
                                    isSelected
                                      ? 'border-[#0F7E8E] ring-1 ring-[#0F7E8E]'
                                      : 'border-slate-200 hover:border-slate-300'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <img
                                      src={c.avatarUrl}
                                      alt={c.name}
                                      referrerPolicy="no-referrer"
                                      className="w-7 h-7 rounded-full object-cover shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <div className="text-xs font-bold text-[#0C336B] truncate">
                                        {c.name}
                                      </div>
                                      <div className="text-[11px] text-slate-500 truncate">
                                        {c.city} · {c.captureChannel}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-1 border-t border-slate-100">
                                    <span className="text-[#16A34A] font-bold">
                                      Fit {c.gamifiedCognitive.globalFit}%
                                    </span>
                                    <span className="text-slate-500">
                                      P{c.gamifiedCognitive.biasFreePercentile}
                                    </span>
                                  </div>

                                  <div className="flex items-center justify-between gap-1">
                                    <button
                                      type="button"
                                      disabled={stageIdx === 0}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        moveCandidateStage(c.id, -1);
                                      }}
                                      title="Retroceder etapa"
                                      className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                                    >
                                      <ArrowLeft className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        showToast(
                                          `Invitación enviada por WhatsApp + Email a ${c.name} para avanzar a siguiente fase`
                                        );
                                      }}
                                      className="flex-1 py-1 px-2 rounded bg-[#0C336B] text-white text-[11px] font-medium hover:bg-[#0F7E8E]"
                                    >
                                      Invitar WA
                                    </button>
                                    <button
                                      type="button"
                                      disabled={stageIdx === ATS_STAGES.length - 1}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        moveCandidateStage(c.id, 1);
                                      }}
                                      title="Avanzar etapa"
                                      className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                                    >
                                      <ArrowRight className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Genomawork-Style Candidate Genome Inspector */}
                <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
                    <img
                      src={inspectedCandidate.avatarUrl}
                      alt={inspectedCandidate.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-mono text-[#0F7E8E] font-semibold">
                        Genoma del Candidato · {inspectedCandidate.id}
                      </div>
                      <h4 className="font-display font-bold text-base text-[#0C336B] truncate">
                        {inspectedCandidate.name}
                      </h4>
                      <div className="text-xs text-slate-500 truncate">
                        {inspectedCandidate.city} · Captado por {inspectedCandidate.captureChannel}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="p-3 rounded-lg bg-[#F0FDF4] border border-emerald-200">
                      <div className="text-[11px] text-slate-600">Ajuste Predictivo</div>
                      <div className="font-display text-2xl font-bold text-[#16A34A] tabular-nums">
                        {inspectedCandidate.gamifiedCognitive.globalFit}%
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
                      <div className="text-[11px] text-slate-600">Percentil Sin Sesgos</div>
                      <div className="font-display text-2xl font-bold text-[#0C336B] tabular-nums">
                        Top {100 - inspectedCandidate.gamifiedCognitive.biasFreePercentile}%
                      </div>
                    </div>
                  </div>

                  {/* Candidate vs Vacancy Role Genome Comparison */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0C336B]">
                        Candidato vs Genoma de {selectedVacancy.title.split(' ')[0]}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">Benchmark meta</span>
                    </div>
                    {[
                      {
                        label: 'Agilidad Cognitiva (Juego)',
                        val: inspectedCandidate.gamifiedCognitive.cognitiveAgility,
                        target: selectedVacancy.roleGenomeBenchmark.cognitiveAgility,
                      },
                      {
                        label: 'Atención al Detalle',
                        val: inspectedCandidate.gamifiedCognitive.attentionToDetail,
                        target: selectedVacancy.roleGenomeBenchmark.attentionToDetail,
                      },
                      {
                        label: 'Velocidad de Decisión',
                        val: inspectedCandidate.gamifiedCognitive.decisionSpeed,
                        target: selectedVacancy.roleGenomeBenchmark.decisionSpeed,
                      },
                      {
                        label: 'Resiliencia bajo Presión',
                        val: inspectedCandidate.gamifiedCognitive.stressResilience,
                        target: selectedVacancy.roleGenomeBenchmark.stressResilience,
                      },
                      {
                        label: 'Ajuste Cultural & DISC',
                        val: inspectedCandidate.culturalFit,
                        target: selectedVacancy.roleGenomeBenchmark.culturalFit,
                      },
                    ].map((dim) => (
                      <div key={dim.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-700">{dim.label}</span>
                          <span className="font-mono tabular-nums text-[#0C336B] font-semibold">
                            {dim.val}% <span className="text-slate-400">/ {dim.target}%</span>
                          </span>
                        </div>
                        <div className="relative w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              dim.val >= dim.target ? 'bg-[#0F7E8E]' : 'bg-[#EAB021]'
                            }`}
                            style={{ width: `${dim.val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Perfil DISC</span>
                      <span className="font-semibold text-[#0C336B]">{inspectedCandidate.discProfile.label}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Videoentrevista Asíncrona</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#0F7E8E] font-medium">
                        <PlayCircle className="w-3.5 h-3.5" /> {inspectedCandidate.videoIntroDuration} min
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          `Entrevista Microsoft Teams + recordatorio WhatsApp enviada a ${inspectedCandidate.name}`
                        )
                      }
                      className="py-2 px-3 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] inline-flex items-center justify-center gap-1.5"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      Agendar Teams
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          `Evaluación gamificada reenviada por WhatsApp a ${inspectedCandidate.name}`
                        )
                      }
                      className="py-2 px-3 rounded-lg bg-[#F8FAFC] border border-slate-300 text-[#0C336B] text-xs font-semibold hover:bg-slate-100 inline-flex items-center justify-center gap-1.5"
                    >
                      <Gamepad2 className="w-3.5 h-3.5 text-[#EAB021]" />
                      Enviar Juego
                    </button>
                  </div>
                </aside>
              </div>
            </div>
          )}

          {/* ROLE 2: EXECUTIVE CHRO DASHBOARD */}
          {roleView === 'ejecutivo' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Time to Hire Promedio', value: '18.6 días', delta: '-55% vs promedio CA' },
                  { label: 'Retención a 12 Meses', value: '92.1%', delta: '+18.1 pts vs baseline' },
                  { label: 'Deserción en Pruebas', value: '6.4%', delta: '-42% gracias a juegos' },
                  { label: 'Ahorro Anualizado RRHH', value: '$148,500', delta: 'ROI 5.4x plataforma' },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-xs text-slate-500">{kpi.label}</div>
                    <div className="font-display text-2xl font-bold text-[#0C336B] mt-1 tabular-nums">
                      {kpi.value}
                    </div>
                    <div className="text-xs font-medium text-[#16A34A] mt-1">{kpi.delta}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
                  <h4 className="font-display font-bold text-sm text-[#0C336B] mb-4">
                    Efectividad por Canal de Captación &amp; País (Centroamérica)
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-4">Canal / Mercado</th>
                          <th className="py-2.5 px-3 text-right">Postulaciones</th>
                          <th className="py-2.5 px-3 text-right">Tasa Finalización Juego</th>
                          <th className="py-2.5 px-3 text-right">Contrataciones</th>
                          <th className="py-2.5 pl-3 text-right">Quality of Hire</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums font-mono">
                        {[
                          { canal: 'WhatsApp Bot · Honduras', post: 840, fin: '94%', cierres: 19, qoh: '91 / 100' },
                          { canal: 'Código QR Sucursales · HN/SV', post: 520, fin: '91%', cierres: 14, qoh: '89 / 100' },
                          { canal: 'LinkedIn RSC · Guatemala/CR', post: 410, fin: '88%', cierres: 11, qoh: '90 / 100' },
                          { canal: 'Portal Empleo Optimum', post: 690, fin: '92%', cierres: 16, qoh: '88 / 100' },
                        ].map((row) => (
                          <tr key={row.canal}>
                            <td className="py-3 pr-4 font-sans font-semibold text-[#0C336B]">{row.canal}</td>
                            <td className="py-3 px-3 text-right text-slate-700">{row.post}</td>
                            <td className="py-3 px-3 text-right text-[#0F7E8E] font-semibold">{row.fin}</td>
                            <td className="py-3 px-3 text-right text-slate-700">{row.cierres}</td>
                            <td className="py-3 pl-3 text-right font-semibold text-[#16A34A]">{row.qoh}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h4 className="font-display font-bold text-sm text-[#0C336B]">
                    Alertas Predictivas de Rotación &amp; Capacitación
                  </h4>
                  <div className="space-y-3 text-xs">
                    <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
                      <div className="flex justify-between font-semibold text-[#0C336B]">
                        <span>Centro de Contacto · San Pedro Sula</span>
                        <span className="text-[#D99B16]">Riesgo Medio (14.2%)</span>
                      </div>
                      <p className="text-slate-600 mt-1">
                        Acción sugerida: Asignar ruta "Protocolos CX Omnicanal" en Academia Optimum Talent.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
                      <div className="flex justify-between font-semibold text-[#0C336B]">
                        <span>Analítica &amp; Finanzas · Tegucigalpa</span>
                        <span className="text-[#16A34A]">Riesgo Bajo (4.8%)</span>
                      </div>
                      <p className="text-slate-600 mt-1">
                        Alta compatibilidad con el Genoma del Cargo (93% promedio de cohorte).
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ROLE 3: CANDIDATE PORTAL DASHBOARD */}
          {roleView === 'candidato' && (() => {
            const cvFullName = candidateCv?.general.fullName.trim() || mainCandidate.name;
            const cvCity = candidateCv?.general.city.trim() || mainCandidate.city;
            const cvCountry = accountCountry?.trim() || mainCandidate.country;
            const cvCurrentExp = candidateCv?.experiences.find(
              (e) => e.isCurrent && (e.position.trim() || e.company.trim())
            );
            const cvLatestExp = candidateCv?.experiences.find(
              (e) => e.position.trim() || e.company.trim()
            );
            const cvTopEducation = candidateCv?.education.find(
              (ed) => ed.degreeTitle.trim() || ed.institution.trim()
            );
            const cvRoleHeadline = candidateCv
              ? cvCurrentExp?.position.trim() ||
                cvLatestExp?.position.trim() ||
                cvTopEducation?.degreeTitle.trim() ||
                'Perfil Profesional (Completa tu CV)'
              : mainCandidate.role;
            const cvAvailability = candidateCv
              ? candidateCv.general.availability?.trim() ||
                (cvCurrentExp
                  ? `Laborando actualmente${cvCurrentExp.company.trim() ? ` · ${cvCurrentExp.company.trim()}` : ''}`
                  : 'Disponibilidad inmediata')
              : mainCandidate.availability;
            const cvInitials = cvFullName
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase() || '')
              .join('');
            const cvPhotoUrl = candidateCv
              ? candidateCv.general.photoUrl
              : mainCandidate.avatarUrl;
            const cvFilledExperiences = candidateCv
              ? candidateCv.experiences.filter((e) => e.company.trim() || e.position.trim()).length
              : 0;
            const cvFilledEducation = candidateCv
              ? candidateCv.education.filter((ed) => ed.institution.trim() || ed.degreeTitle.trim())
              : [];

            return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-4">
                  {cvPhotoUrl ? (
                    <img
                      src={cvPhotoUrl}
                      alt={cvFullName}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[#0C336B] text-white font-display font-bold text-lg flex items-center justify-center border border-slate-200 shrink-0">
                      {cvInitials || 'CV'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h4 className="font-display font-bold text-base text-[#0C336B] truncate">
                      {cvFullName}
                    </h4>
                    <div className="text-xs text-slate-600">{cvRoleHeadline}</div>
                    <div className="text-xs text-[#0F7E8E] font-medium mt-0.5">
                      {cvCity}, {cvCountry} · {cvAvailability}
                    </div>
                    {candidateCv?.general.email && (
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">
                        {candidateCv.general.email}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
                  {candidateCv && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Disponibilidad</span>
                        <span className="font-semibold text-[#16A34A] text-right max-w-[60%] truncate">
                          {cvAvailability}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">DNI / Identidad</span>
                        <span className="font-mono font-semibold text-[#0C336B]">
                          {candidateCv.general.nationalId || 'Pendiente'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Celular</span>
                        <span className="font-mono text-slate-700">
                          {candidateCv.general.phone || 'Pendiente'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Experiencias Laborales</span>
                        <span className="font-mono font-semibold text-[#0C336B]">
                          {cvFilledExperiences} registrada(s)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Formación Académica</span>
                        <span className="font-semibold text-[#0C336B] text-right max-w-[60%] truncate">
                          {cvFilledEducation[0]?.level || 'Pendiente'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Conocimientos Técnicos</span>
                        <span className="font-mono font-semibold text-[#0F7E8E]">
                          {candidateCv.technicalSkills.filter((s) => s.name.trim()).length} registrados
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">Genoma Cognitivo</span>
                    <span className="font-mono font-bold text-[#16A34A]">
                      {mainCandidate.gamifiedCognitive.globalFit}% Fit
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Perfil DISC</span>
                    <span className="font-semibold text-[#0C336B]">{mainCandidate.discProfile.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Video Presentación</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[#0F7E8E]">
                      <PlayCircle className="w-3.5 h-3.5" /> {mainCandidate.videoIntroDuration} min
                    </span>
                  </div>
                </div>

                {onOpenCvEditor && (
                  <button
                    type="button"
                    onClick={onOpenCvEditor}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#EAB021]" />
                    Editar Mi Perfil / Currículum Vitae
                  </button>
                )}

                <div className="pt-4 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-800 mb-2">
                    Bóveda Documental Verificada
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {mainCandidate.verifiedDocs.map((doc) => (
                      <li key={doc} className="flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                        <span>{doc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-display font-bold text-base text-[#0C336B]">
                      Trazabilidad de Mis Postulaciones &amp; Reporte de Neurociencia
                    </h4>
                    <p className="text-xs text-slate-500">
                      Postulaciones enviadas y feedback transparente en Optimum Talent ATS+
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {onOpenNotifications && (
                      <button
                        type="button"
                        onClick={onOpenNotifications}
                        className="px-3.5 py-2 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-1.5"
                      >
                        <Bell className="w-3.5 h-3.5 text-[#EAB021]" />
                        <span>Notificaciones</span>
                        {unreadNotificationsCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-[#EAB021] text-[#0C336B] font-mono text-[10px] font-bold">
                            {unreadNotificationsCount}
                          </span>
                        )}
                      </button>
                    )}
                    {onOpenVacancies && (
                      <button
                        type="button"
                        onClick={onOpenVacancies}
                        className="px-3.5 py-2 rounded-lg bg-[#0F7E8E] text-white text-xs font-semibold hover:bg-[#0C336B] transition-colors"
                      >
                        Explorar Oportunidades Laborales
                      </button>
                    )}
                  </div>
                </div>

                {followUpFeedback && (
                  <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D] font-medium flex items-center gap-2">
                    <MailCheck className="w-4 h-4 shrink-0" />
                    <span>{followUpFeedback}</span>
                  </div>
                )}

                {candidateApplications.length > 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-[#0C336B]">
                        Seguimiento de Mis Postulaciones en Portal de Vacantes ({candidateApplications.length})
                      </div>
                      <span className="text-[11px] text-slate-500">
                        Visualiza tu etapa actual y envía recordatorio de disponibilidad
                      </span>
                    </div>
                    <div className="space-y-3">
                      {candidateApplications.map((app) => {
                        const isDiscarded = app.status === 'Descartado';
                        const currentStageIdx = CANDIDATE_PROCESS_STAGES.indexOf(app.status);
                        const relatedJob = jobPostings.find((j) => j.id === app.jobId);
                        const isMasterPublisher = relatedJob?.createdByRole === 'master';
                        const targetLabel = isMasterPublisher
                          ? `Usuario Maestro (${relatedJob?.createdByEmail || 'optimuntalent@gmail.com'})`
                          : `Empresa Contratante (${relatedJob?.companyName || app.companyName}${
                              relatedJob?.createdByEmail ? ` · ${relatedJob.createdByEmail}` : ''
                            })`;
                        const sentFollowUps = app.followUpMessages || [];
                        const isSendingNow = sendingFollowUpAppId === app.id;
                        const isExpanded = expandedFollowUpAppId === app.id;

                        return (
                          <div
                            key={app.id}
                            className={`p-4 rounded-xl border space-y-3 ${
                              isDiscarded
                                ? 'bg-white border-slate-200'
                                : 'bg-white border-emerald-200 shadow-xs'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                              <div className="space-y-0.5">
                                <div className="font-bold text-sm text-[#0C336B]">
                                  {app.jobTitle}
                                </div>
                                <div className="text-slate-600 flex flex-wrap items-center gap-2">
                                  <span className="inline-flex items-center gap-1 font-medium">
                                    <Building2 className="w-3.5 h-3.5 text-[#0F7E8E]" />
                                    {app.companyName}
                                  </span>
                                  <span>· Postulado el {app.appliedAt}</span>
                                </div>
                                {!isDiscarded && (
                                  <div className="text-[11px] text-slate-500 pt-0.5">
                                    Publicada por: <strong className="text-[#0C336B]">{targetLabel}</strong>
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {typeof app.matchPercentage === 'number' && (
                                  <span
                                    className={`px-2.5 py-1 rounded-md border font-mono text-[11px] font-bold ${
                                      app.matchPercentage >= 70
                                        ? 'bg-[#F0FDF4] text-[#15803D] border-emerald-200'
                                        : 'bg-rose-50 text-rose-700 border-rose-200'
                                    }`}
                                  >
                                    Requisitos: {app.matchPercentage}% (Mín. 70%)
                                  </span>
                                )}
                                <span
                                  className={`px-2.5 py-1 rounded-md border font-mono text-[11px] font-semibold ${
                                    isDiscarded
                                      ? 'bg-slate-100 text-slate-600 border-slate-300'
                                      : app.status === 'Contratado'
                                        ? 'bg-[#F0FDF4] text-[#16A34A] border-emerald-200'
                                        : 'bg-teal-50 text-[#0F7E8E] border-teal-200'
                                  }`}
                                >
                                  {isDiscarded
                                    ? app.autoDecision === 'Descartado Automáticamente'
                                      ? 'Descartado Automáticamente'
                                      : 'Proceso Finalizado (No seleccionado)'
                                    : `Etapa: ${app.status}`}
                                </span>
                              </div>
                            </div>

                            {app.autoDecisionNote && (
                              <div
                                className={`p-2.5 rounded-lg border text-[11px] font-medium ${
                                  isDiscarded
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : 'bg-[#F0FDF4] text-[#15803D] border-emerald-200'
                                }`}
                              >
                                {app.autoDecisionNote}
                              </div>
                            )}

                            {/* 6-Stage Candidate Process Stepper */}
                            {!isDiscarded && (
                              <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
                                {CANDIDATE_PROCESS_STAGES.map((stageName, sIdx) => {
                                  const completedOrCurrent = sIdx <= currentStageIdx;
                                  const isCurrent = sIdx === currentStageIdx;
                                  return (
                                    <div
                                      key={stageName}
                                      className={`px-2 py-1.5 rounded text-center text-[10px] font-semibold border ${
                                        isCurrent
                                          ? 'bg-[#0C336B] text-white border-[#0C336B]'
                                          : completedOrCurrent
                                            ? 'bg-[#F0FDF4] text-[#15803D] border-emerald-200'
                                            : 'bg-slate-50 text-slate-400 border-slate-200'
                                      }`}
                                    >
                                      {sIdx + 1}. {stageName}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Follow-up Automatic Email Button & Sent Log */}
                            {!isDiscarded && onSendFollowUp && (
                              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                                <div className="text-[11px] text-slate-600">
                                  ¿Deseas confirmar que sigues atento al proceso?
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  {sentFollowUps.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedFollowUpAppId(isExpanded ? null : app.id)
                                      }
                                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-[#0C336B] font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
                                    >
                                      <MailCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                                      {isExpanded
                                        ? 'Ocultar Mensajes'
                                        : `Mensajes Enviados (${sentFollowUps.length})`}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isSendingNow}
                                    onClick={async () => {
                                      setSendingFollowUpAppId(app.id);
                                      const rec = await onSendFollowUp(app);
                                      setSendingFollowUpAppId(null);
                                      setExpandedFollowUpAppId(app.id);
                                      setFollowUpFeedback(
                                        `Mensaje automático enviado a ${rec.toEmail} (${
                                          rec.recipientRole === 'master'
                                            ? 'Usuario Maestro'
                                            : 'Empresa Contratante'
                                        }) confirmando tu interés y disponibilidad.`
                                      );
                                    }}
                                    className="px-3.5 py-1.5 rounded-lg bg-[#0C336B] text-white font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                                  >
                                    {isSendingNow ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Send className="w-3.5 h-3.5 text-[#EAB021]" />
                                    )}
                                    Enviar Seguimiento Automático
                                  </button>
                                </div>
                              </div>
                            )}

                            {!isDiscarded && sentFollowUps.length > 0 && isExpanded && (
                              <div className="space-y-2 pt-1">
                                {sentFollowUps.map((msg) => (
                                  <div
                                    key={msg.id}
                                    className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200 text-[11px] space-y-1"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[#0C336B] font-semibold">
                                      <span>
                                        Enviado a {msg.toName} ({msg.toEmail})
                                      </span>
                                      <span className="font-mono text-slate-400">{msg.sentAt}</span>
                                    </div>
                                    <div className="text-slate-700">
                                      <strong>Asunto:</strong> {msg.subject}
                                    </div>
                                    <div className="text-slate-600 whitespace-pre-line leading-relaxed pt-1">
                                      {msg.body}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {isDiscarded && app.rejectionEmail && (
                              <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600 whitespace-pre-line">
                                <div className="font-semibold text-[#0C336B] mb-0.5">
                                  Correo recibido ({app.rejectionEmail.toEmail}):
                                </div>
                                {app.rejectionEmail.body}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  profileRole === 'candidate' && (
                    <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-slate-600">
                        <Clock className="w-4 h-4 text-[#0F7E8E]" />
                        <span>
                          Aún no tienes postulaciones activas en el Portal de Vacantes. Aplica a una plaza para dar seguimiento a tu etapa aquí.
                        </span>
                      </div>
                      {onOpenVacancies && (
                        <button
                          type="button"
                          onClick={onOpenVacancies}
                          className="px-3 py-1.5 rounded-lg bg-[#0C336B] text-white font-semibold hover:bg-[#0F7E8E]"
                        >
                          Ver Vacantes
                        </button>
                      )}
                    </div>
                  )
                )}

                <div className="divide-y divide-slate-200 text-xs">
                  {[
                    {
                      vac: 'Líder de Analítica de Datos & Power BI',
                      emp: 'Banco Atlántida Corporativo · Tegucigalpa',
                      etapa: mainCandidate.atsStage,
                      match: `${mainCandidate.gamifiedCognitive.globalFit}%`,
                      next: 'Entrevista con Gerencia de BI vía Microsoft Teams',
                    },
                    {
                      vac: 'Arquitecto Cloud Azure & SQL',
                      emp: 'Grupo Financiero Regional · Centroamérica',
                      etapa: 'Juego Cognitivo Completado',
                      match: '91%',
                      next: 'Resultados gamificados validados sin sesgos (Top 4%)',
                    },
                  ].map((post) => (
                    <div
                      key={post.vac}
                      className="py-4 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-sm text-[#0C336B]">{post.vac}</div>
                        <div className="text-slate-500 mt-0.5">{post.emp}</div>
                        <div className="text-slate-700 mt-1">Próximo paso: {post.next}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-sm text-[#16A34A] tabular-nums">
                          Match {post.match}
                        </div>
                        <div className="text-xs font-semibold text-[#0F7E8E] mt-0.5">
                          Etapa: {post.etapa}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#EAB021]" />
                    <span>
                      <strong className="text-[#0C336B]">Academia Optimum Talent:</strong> Certificación Azure Synapse &amp; DAX (+450 XP)
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[#0F7E8E]">85% Ruta Completada</span>
                </div>
              </div>
            </div>
            );
          })()}
        </div>
      )}

      {/* 2. NAVIGATION MAP */}
      {subTab === 'navegacion' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex items-center gap-2">
            <Map className="w-5 h-5 text-[#0F7E8E]" />
            <h3 className="font-display text-lg font-bold text-[#0C336B]">
              Mapa de Navegación Multi-Portal — Optimum Talent ATS+
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              {
                portal: '1. Portal Candidatos & QR/WA',
                routes: [
                  '/empleo (Sitio Marca Empleadora)',
                  '/qr/:vacante (Captura Presencial)',
                  '/juegos-cognitivos (Neurociencia)',
                  '/video-entrevista (Asíncrona)',
                  '/mi-pasaporte (CV + Documentos)',
                  '/academia (Cursos & XP)',
                ],
              },
              {
                portal: '2. Optimum Talent ATS+ (TA)',
                routes: [
                  '/ats/multiposting (Portales + QR)',
                  '/ats/kanban (Pipeline 6 Etapas)',
                  '/ats/genoma (Benchmark del Cargo)',
                  '/talent-pool (Banco Regional)',
                  '/entrevistas (Sync Teams/Meet)',
                  '/whatsapp-bot (Mensajería Masiva)',
                ],
              },
              {
                portal: '3. Portal Empresarial (CHRO)',
                routes: [
                  '/ejecutivo (KPIs & Rotación IA)',
                  '/aprobaciones (Presupuesto Plaza)',
                  '/brechas (Skill Gap Corporativo)',
                  '/capacitacion (Rutas Academia)',
                  '/facturacion (Plan & Suscripción)',
                  '/configuracion (SSO & RBAC)',
                ],
              },
              {
                portal: '4. Administración SaaS',
                routes: [
                  '/admin/tenants (Multi-País CA)',
                  '/admin/baremos (Normas Cognitivas)',
                  '/admin/auditoria (Logs T-SQL)',
                  '/admin/ia-guardrails (Anti-Sesgo)',
                  '/admin/integraciones (APIs)',
                ],
              },
            ].map((node) => (
              <div key={node.portal} className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-3">
                <div className="font-display font-bold text-sm text-[#0C336B] pb-2 border-b border-slate-200">
                  {node.portal}
                </div>
                <ul className="space-y-1.5 font-mono text-[11px] text-slate-700">
                  {node.routes.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. USER JOURNEY */}
      {subTab === 'journey' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0C336B]">
                User Journey End-to-End (Captación QR/WhatsApp + Gamificación)
              </h3>
              <p className="text-xs text-slate-500">
                Flujo de experiencia sin fricción diseñado para alto volumen y posiciones especializadas
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setJourneyActor('candidato')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                  journeyActor === 'candidato' ? 'bg-[#0C336B] text-white' : 'text-slate-600'
                }`}
              >
                Viaje del Candidato
              </button>
              <button
                type="button"
                onClick={() => setJourneyActor('reclutador')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                  journeyActor === 'reclutador' ? 'bg-[#0C336B] text-white' : 'text-slate-600'
                }`}
              >
                Viaje del Reclutador
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {JOURNEY_DATA[journeyActor].map((item) => (
              <div key={item.step} className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 flex flex-col justify-between space-y-3">
                <div>
                  <div className="font-display font-bold text-xs text-[#0F7E8E]">{item.step}</div>
                  <div className="text-xs font-semibold text-[#0C336B] mt-2">{item.action}</div>
                </div>
                <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600">
                  <strong className="text-slate-800">Sistema:</strong> {item.system}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. STRUCTURAL WIREFRAMES */}
      {subTab === 'wireframes' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-display font-bold text-sm text-[#0C336B]">
                Wireframe A · Ficha Genoma del Candidato &amp; Video Asíncrono
              </h4>
              <FileText className="w-4 h-4 text-slate-400" />
            </div>
            <div className="border border-dashed border-slate-300 rounded-lg p-4 bg-[#F8FAFC] space-y-3 font-mono text-[11px] text-slate-600">
              <div className="p-2.5 bg-white border border-slate-200 rounded flex justify-between">
                <span>[Avatar + Canal QR/WA + Percentil Sin Sesgos]</span>
                <span className="text-[#16A34A] font-bold">[Fit Genoma: 94%]</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 p-3 bg-white border border-slate-200 rounded space-y-2">
                  <div>[Comparativa Candidato vs Genoma del Puesto]</div>
                  <div>[Neurociencia Cognitiva + DISC + Power BI]</div>
                  <div>[Brechas → Ruta Academia Optimum Talent]</div>
                </div>
                <div className="p-3 bg-white border border-slate-200 rounded space-y-2">
                  <div>[Video Pitch 90s]</div>
                  <div>[Docs Verificados]</div>
                  <div>[CTA: Invitar WA]</div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-display font-bold text-sm text-[#0C336B]">
                Wireframe B · Juego Cognitivo Móvil &amp; Multiposting QR
              </h4>
              <Users className="w-4 h-4 text-slate-400" />
            </div>
            <div className="border border-dashed border-slate-300 rounded-lg p-4 bg-[#F8FAFC] space-y-3 font-mono text-[11px] text-slate-600">
              <div className="p-2.5 bg-white border border-slate-200 rounded flex justify-between">
                <span>[Escaneo QR / Link WhatsApp Bot]</span>
                <span>[Reto 1 de 4 · 12 min]</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-4 bg-white border border-slate-200 rounded">
                  [Dinámica Gamificada: Atención &amp; Patrones]
                </div>
                <div className="p-4 bg-white border border-slate-200 rounded">
                  [Registro de Precisión y Tiempo de Reacción]
                </div>
              </div>
              <div className="p-2.5 bg-white border border-slate-200 rounded text-center">
                [Cálculo Vectorial sin Sesgos → Ranking Automático en ATS+]
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
