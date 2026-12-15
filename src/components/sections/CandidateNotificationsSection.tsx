import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellRing,
  Briefcase,
  Building2,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileText,
  Loader2,
  Mail,
  MailCheck,
  MapPin,
  MessageCircle,
  Pencil,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  ApplicationStage,
  CandidateCvData,
  CandidateNotification,
  EmploymentApplicationFormData,
  FollowUpEmailRecord,
  JobApplication,
  JobPosting,
  ProvisionedAccount,
} from '../../types/optimum';
import { EmploymentApplicationModal } from '../EmploymentApplicationModal';
import { downloadEmploymentApplicationPdf } from '../../utils/employmentApplicationPdf';
import {
  evaluateCandidateEligibility,
  getJobMinMatchPercentage,
  MINIMUM_ADVANCE_PERCENTAGE,
} from './VacanciesPortalSection';

interface CandidateNotificationsSectionProps {
  currentAccount: ProvisionedAccount;
  accounts: ProvisionedAccount[];
  notifications: CandidateNotification[];
  candidateApplications: JobApplication[];
  publishedJobs: JobPosting[];
  candidateCv: CandidateCvData;
  onMarkAsRead: (notificationId: string) => void;
  onMarkAllAsRead: () => void;
  onApplyToJob: (
    job: JobPosting,
    employmentForm?: EmploymentApplicationFormData
  ) => Promise<JobApplication | null>;
  onSendFollowUp?: (application: JobApplication) => Promise<FollowUpEmailRecord>;
  onOpenVacancies: () => void;
  onOpenCvEditor: () => void;
}

const PROCESS_STAGES: ApplicationStage[] = [
  'Postulado',
  'Filtro IA / Revisión',
  'Evaluación Psicométrica',
  'Entrevista',
  'Oferta',
  'Contratado',
];

type NotificationTab = 'todo' | 'alertas' | 'postulaciones' | 'vacantes';

export const CandidateNotificationsSection: React.FC<CandidateNotificationsSectionProps> = ({
  currentAccount,
  accounts,
  notifications,
  candidateApplications,
  publishedJobs,
  candidateCv,
  onMarkAsRead,
  onMarkAllAsRead,
  onApplyToJob,
  onSendFollowUp,
  onOpenVacancies,
  onOpenCvEditor,
}) => {
  const [activeTab, setActiveTab] = useState<NotificationTab>('todo');
  const [expandedNotifId, setExpandedNotifId] = useState<string | null>(null);
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);
  const [applicationFormJob, setApplicationFormJob] = useState<JobPosting | null>(null);
  const [sendingFollowUpId, setSendingFollowUpId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'warning';
    message: string;
  } | null>(null);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const appliedJobIds = useMemo(
    () => new Set(candidateApplications.map((a) => a.jobId)),
    [candidateApplications]
  );

  const availableNewVacancies = useMemo(
    () => publishedJobs.filter((j) => j.status === 'Publicada' && !appliedJobIds.has(j.id)),
    [publishedJobs, appliedJobIds]
  );

  const eligibleVacanciesCount = useMemo(
    () =>
      availableNewVacancies.filter(
        (j) => evaluateCandidateEligibility(candidateCv, j).meetsThreshold
      ).length,
    [availableNewVacancies, candidateCv]
  );

  const activeApplicationsCount = useMemo(
    () => candidateApplications.filter((a) => a.status !== 'Descartado').length,
    [candidateApplications]
  );

  const getCompanyLogo = (companyName: string): string | undefined => {
    const matched = accounts.find(
      (a) =>
        a.role === 'company' &&
        a.organization.toLowerCase() === companyName.toLowerCase() &&
        a.logoUrl
    );
    return matched?.logoUrl;
  };

  const handleSubmitApplicationForm = async (
    job: JobPosting,
    completedForm: EmploymentApplicationFormData
  ) => {
    const jobMinPct = getJobMinMatchPercentage(job);
    setApplyingJobId(job.id);
    const created = await onApplyToJob(job, completedForm);
    setApplyingJobId(null);
    setApplicationFormJob(null);

    if (!created) return;

    if (created.status === 'Descartado') {
      setFeedback({
        type: 'warning',
        message: `Solicitud RHR-01 enviada. Tu postulación a "${job.title}" obtuvo ${created.matchPercentage}% de requisitos (mínimo ${jobMinPct}%). La plataforma descartó automáticamente la postulación y envió el correo programado a ${created.candidateEmail}.`,
      });
    } else {
      setFeedback({
        type: 'success',
        message: `¡Solicitud RHR-01 enviada y postulación aprobada para avanzar (${created.matchPercentage}% requisitos)! Ya estás en "${created.status}" para "${job.title}". Se envió notificación automática a tu Plataforma, Correo y WhatsApp.`,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#0C336B] text-white flex items-center justify-center shrink-0">
            <BellRing className="w-6 h-6 text-[#EAB021]" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#0F7E8E]">
              Centro de Alertas Multicanal · Plataforma, Correo &amp; WhatsApp
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B]">
              Notificaciones, Postulaciones &amp; Nuevas Vacantes
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Recibe avisos automáticos cada vez que avances de etapa en un proceso, revisa tus postulaciones activas y postúlate a nuevas oportunidades disponibles para {currentAccount.fullName}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllAsRead}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0C336B] hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <CheckCheck className="w-3.5 h-3.5 text-[#16A34A]" />
              Marcar Todas Leídas ({unreadCount})
            </button>
          )}
          <button
            type="button"
            onClick={onOpenVacancies}
            className="px-3.5 py-2 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-1.5"
          >
            <Briefcase className="w-3.5 h-3.5 text-[#EAB021]" />
            Portal Completo de Vacantes
          </button>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Notificaciones Recibidas</div>
          <div className="font-display text-2xl font-bold text-[#0C336B] mt-1 tabular-nums">
            {notifications.length}
          </div>
          <div className="text-xs font-medium text-[#0F7E8E] mt-1">
            {unreadCount > 0
              ? `${unreadCount} sin leer · Plataforma, Email y WhatsApp`
              : 'Todas las alertas al día'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Mis Postulaciones</div>
          <div className="font-display text-2xl font-bold text-[#0C336B] mt-1 tabular-nums">
            {candidateApplications.length}
          </div>
          <div className="text-xs font-medium text-[#16A34A] mt-1">
            {activeApplicationsCount} proceso(s) activo(s) en seguimiento
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Nuevas Plazas para Aplicar</div>
          <div className="font-display text-2xl font-bold text-[#0C336B] mt-1 tabular-nums">
            {availableNewVacancies.length}
          </div>
          <div className="text-xs font-medium text-[#0F7E8E] mt-1">
            {eligibleVacanciesCount} con cumplimiento apto según tu CV
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            feedback.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-[#F0FDF4] border-emerald-200 text-[#15803D]'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline shrink-0"
          >
            Ocultar
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl w-fit">
        {[
          { id: 'todo' as NotificationTab, label: 'Vista Completa' },
          {
            id: 'alertas' as NotificationTab,
            label: `Notificaciones (${notifications.length})`,
          },
          {
            id: 'postulaciones' as NotificationTab,
            label: `Mis Postulaciones (${candidateApplications.length})`,
          },
          {
            id: 'vacantes' as NotificationTab,
            label: `Nuevas Plazas (${availableNewVacancies.length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-[#0C336B] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. AUTOMATIC MULTI-CHANNEL NOTIFICATIONS */}
      {(activeTab === 'todo' || activeTab === 'alertas') && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#0F7E8E]" />
              <h3 className="font-display font-bold text-base text-[#0C336B]">
                Notificaciones Automáticas (Plataforma, Correo y WhatsApp)
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              Cada avance de etapa envía aviso automático a los 3 canales
            </span>
          </div>

          {notifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Aún no tienes notificaciones registradas. Cuando avances de etapa en una postulación o se publiquen nuevas plazas, aparecerán aquí automáticamente.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {notifications.map((notif) => {
                const isExpanded = expandedNotifId === notif.id;
                const badgeStyle =
                  notif.type === 'avance-proceso' || notif.type === 'alta-candidato'
                    ? 'bg-[#F0FDF4] text-[#15803D] border-emerald-200'
                    : notif.type === 'nueva-vacante' || notif.type === 'actualizacion-perfil'
                      ? 'bg-teal-50 text-[#0F7E8E] border-teal-200'
                      : notif.type === 'recuperacion-contrasena'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200';
                const badgeLabel =
                  notif.type === 'avance-proceso'
                    ? 'Avance en Selección'
                    : notif.type === 'nueva-vacante'
                      ? 'Nueva Plaza Publicada'
                      : notif.type === 'alta-candidato'
                        ? 'Alta de Candidato'
                        : notif.type === 'actualizacion-perfil'
                          ? 'Perfil Actualizado'
                          : notif.type === 'recuperacion-contrasena'
                            ? 'Seguridad / Contraseña'
                            : 'Cierre de Proceso';

                return (
                  <div
                    key={notif.id}
                    className={`p-5 space-y-3 text-xs transition-colors ${
                      notif.read ? 'bg-white' : 'bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {!notif.read && (
                            <span
                              className="w-2 h-2 rounded-full bg-[#EAB021] shrink-0"
                              title="Sin leer"
                            />
                          )}
                          <span
                            className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${badgeStyle}`}
                          >
                            {badgeLabel}
                          </span>
                          {notif.newStage && (
                            <span className="px-2 py-0.5 rounded border border-slate-200 bg-white font-mono text-[11px] font-semibold text-[#0C336B]">
                              Etapa: {notif.newStage}
                            </span>
                          )}
                          <span className="font-mono text-[11px] text-slate-400">
                            {notif.createdAt}
                          </span>
                        </div>

                        <h4 className="font-display font-bold text-sm text-[#0C336B]">
                          {notif.title}
                        </h4>
                        <p className="text-slate-600 leading-relaxed">{notif.message}</p>

                        {/* 3-Channel Dispatch Confirmation */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {notif.channels.platform && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white text-[11px] font-medium text-[#0C336B]">
                              <Bell className="w-3 h-3 text-[#0F7E8E]" />
                              Plataforma ✓
                            </span>
                          )}
                          {notif.channels.email.sent && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-200 bg-[#F0FDF4] text-[11px] font-medium text-[#15803D]">
                              <Mail className="w-3 h-3" />
                              Correo: {notif.channels.email.toEmail} ✓
                            </span>
                          )}
                          {notif.channels.whatsapp.sent && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-200 bg-[#F0FDF4] text-[11px] font-medium text-[#15803D]">
                              <MessageCircle className="w-3 h-3" />
                              WhatsApp: {notif.channels.whatsapp.toPhone} ✓
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedNotifId(isExpanded ? null : notif.id)
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-[#0C336B] font-semibold hover:bg-white inline-flex items-center gap-1"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="w-3.5 h-3.5" />
                              Ocultar Mensajes
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3.5 h-3.5" />
                              Ver Mensajes Enviados
                            </>
                          )}
                        </button>

                        {!notif.read && (
                          <button
                            type="button"
                            onClick={() => onMarkAsRead(notif.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#0C336B] text-white font-semibold hover:bg-[#0F7E8E]"
                          >
                            Marcar Leída
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div
                        className={`grid grid-cols-1 gap-3 pt-2 ${
                          notif.channels.whatsapp.sent ? 'lg:grid-cols-2' : ''
                        }`}
                      >
                        {notif.channels.email.sent && (
                          <div className="p-3.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                            <div className="font-bold text-[#0C336B] flex items-center gap-1.5">
                              <MailCheck className="w-3.5 h-3.5 text-[#0F7E8E]" />
                              Correo Electrónico Enviado ({notif.channels.email.toEmail})
                            </div>
                            <div className="text-[11px] text-slate-700">
                              <strong>Asunto:</strong> {notif.channels.email.subject}
                            </div>
                            <div className="text-[11px] text-slate-600 whitespace-pre-line bg-[#F8FAFC] p-2.5 rounded border border-slate-200">
                              {notif.channels.email.body}
                            </div>
                          </div>
                        )}

                        {notif.channels.whatsapp.sent && (
                          <div className="p-3.5 rounded-lg bg-white border border-emerald-200 space-y-1.5">
                            <div className="font-bold text-[#15803D] flex items-center gap-1.5">
                              <MessageCircle className="w-3.5 h-3.5 text-[#16A34A]" />
                              Mensaje de WhatsApp Enviado ({notif.channels.whatsapp.toPhone})
                            </div>
                            <div className="text-[11px] text-slate-700 bg-[#F0FDF4] p-3 rounded border border-emerald-200 leading-relaxed">
                              {notif.channels.whatsapp.message}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              Despachado: {notif.channels.whatsapp.sentAt}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 2. CANDIDATE APPLICATIONS TRACKER */}
      {(activeTab === 'todo' || activeTab === 'postulaciones') && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0F7E8E]" />
              <h3 className="font-display font-bold text-base text-[#0C336B]">
                Mis Postulaciones &amp; Etapa del Proceso ({candidateApplications.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={onOpenVacancies}
              className="text-xs font-semibold text-[#0F7E8E] hover:underline"
            >
              Ver en Portal de Vacantes →
            </button>
          </div>

          {candidateApplications.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 space-y-2">
              <Clock className="w-7 h-7 text-slate-300 mx-auto" />
              <p>Aún no has enviado postulaciones. Revisa las nuevas plazas vacantes abajo para aplicar.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {candidateApplications.map((app) => {
                const isDiscarded = app.status === 'Descartado';
                const stageIdx = PROCESS_STAGES.indexOf(app.status);
                const compLogo = getCompanyLogo(app.companyName);
                const isSending = sendingFollowUpId === app.id;

                return (
                  <div key={app.id} className="p-5 space-y-3 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        {compLogo && (
                          <div className="w-10 h-10 rounded-lg border border-slate-200 bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                            <img
                              src={compLogo}
                              alt={app.companyName}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        )}
                        <div>
                          <div className="font-display font-bold text-sm text-[#0C336B]">
                            {app.jobTitle}
                          </div>
                          <div className="text-slate-600 flex flex-wrap items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0F7E8E]">
                              <Building2 className="w-3.5 h-3.5" />
                              {app.companyName}
                            </span>
                            <span>· Postulado el {app.appliedAt}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {typeof app.matchPercentage === 'number' && (() => {
                          const appJob = publishedJobs.find((j) => j.id === app.jobId);
                          const appMinPct = getJobMinMatchPercentage(appJob);
                          return (
                          <span
                            className={`px-2.5 py-1 rounded border font-mono text-[11px] font-bold ${
                              app.matchPercentage >= appMinPct
                                ? 'bg-[#F0FDF4] text-[#15803D] border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {app.matchPercentage}% Requisitos
                          </span>
                          );
                        })()}
                        <span
                          className={`px-2.5 py-1 rounded border font-mono text-[11px] font-semibold ${
                            isDiscarded
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : app.status === 'Contratado'
                                ? 'bg-[#F0FDF4] text-[#16A34A] border-emerald-200'
                                : 'bg-teal-50 text-[#0F7E8E] border-teal-200'
                          }`}
                        >
                          {isDiscarded ? 'Descartado' : `Etapa: ${app.status}`}
                        </span>
                      </div>
                    </div>

                    {!isDiscarded && (
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
                        {PROCESS_STAGES.map((stageName, sIdx) => {
                          const completedOrCurrent = sIdx <= stageIdx;
                          const isCurrent = sIdx === stageIdx;
                          return (
                            <div
                              key={stageName}
                              className={`px-2 py-1.5 rounded text-center text-[10px] font-semibold border ${
                                isCurrent
                                  ? 'bg-[#0C336B] text-white border-[#0C336B]'
                                  : completedOrCurrent
                                    ? 'bg-[#F0FDF4] text-[#15803D] border-emerald-200'
                                    : 'bg-[#F8FAFC] text-slate-400 border-slate-200'
                              }`}
                            >
                              {sIdx + 1}. {stageName}
                            </div>
                          );
                        })}
                      </div>
                    )}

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

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {app.employmentApplicationForm && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadEmploymentApplicationPdf(app.employmentApplicationForm!, {
                              jobTitle: app.jobTitle,
                              companyName: app.companyName,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[#0C336B] font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5 text-[#0F7E8E]" />
                          Descargar Solicitud RHR-01 (PDF)
                        </button>
                      )}
                      {!isDiscarded && onSendFollowUp && (
                        <div className="flex flex-wrap items-center gap-2 ml-auto">
                          <span className="text-[11px] text-slate-500">
                            ¿Deseas confirmar tu interés al reclutador?
                          </span>
                          <button
                            type="button"
                            disabled={isSending}
                            onClick={async () => {
                              setSendingFollowUpId(app.id);
                              const rec = await onSendFollowUp(app);
                              setSendingFollowUpId(null);
                              setFeedback({
                                type: 'success',
                                message: `Seguimiento automático enviado a ${rec.toEmail} para "${app.jobTitle}".`,
                              });
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0C336B] text-white font-semibold hover:bg-[#0F7E8E] inline-flex items-center gap-1.5 disabled:opacity-60"
                          >
                            {isSending ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Send className="w-3.5 h-3.5 text-[#EAB021]" />
                            )}
                            Enviar Seguimiento
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3. NEW VACANCIES AVAILABLE TO APPLY */}
      {(activeTab === 'todo' || activeTab === 'vacantes') && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#EAB021]" />
              <div>
                <h3 className="font-display font-bold text-base text-[#0C336B]">
                  Nuevas Plazas Vacantes a las que Puedes Aplicar ({availableNewVacancies.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Evaluación automática según tu CV y el porcentaje mínimo de cada plaza (por defecto {MINIMUM_ADVANCE_PERCENTAGE}%)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenCvEditor}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0C336B] hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5 text-[#0F7E8E]" />
              Actualizar Mi CV
            </button>
          </div>

          {availableNewVacancies.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Ya te has postulado a todas las vacantes publicadas actualmente. Te notificaremos apenas se aprueben nuevas plazas.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {availableNewVacancies.map((job) => {
                const evalRes = evaluateCandidateEligibility(candidateCv, job);
                const jobMinPct = evalRes.requiredMatchPercentage;
                const meetsThreshold = evalRes.meetsThreshold;
                const compLogo = getCompanyLogo(job.companyName);
                const isApplying = applyingJobId === job.id;

                return (
                  <div
                    key={job.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                  >
                    <div className="flex items-start gap-3 flex-1">
                      {compLogo && (
                        <div className="w-11 h-11 rounded-lg border border-slate-200 bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          <img
                            src={compLogo}
                            alt={job.companyName}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-bold text-sm text-[#0C336B]">
                            {job.title}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[11px] font-bold ${
                              meetsThreshold
                                ? 'bg-[#F0FDF4] text-[#15803D] border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {evalRes.matchPercentage}% Ajuste con tu CV ({meetsThreshold ? `Apto ≥${jobMinPct}%` : `Bajo ${jobMinPct}%`})
                          </span>
                        </div>
                        <div className="text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0F7E8E]">
                            <Building2 className="w-3.5 h-3.5" />
                            {job.companyName}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {job.city}, {job.country}
                          </span>
                          <span>· {job.modality}</span>
                          <span className="font-semibold text-[#0C336B]">· {job.salaryRange}</span>
                        </div>
                        <div className="text-slate-500">
                          <strong>Requisitos:</strong> {job.requirements.minEducationLevel} ·{' '}
                          {job.requirements.minExperienceYears} año(s) exp. afín al título (tu CV:{' '}
                          <span
                            className={
                              evalRes.experienceMet
                                ? 'font-semibold text-[#15803D]'
                                : 'font-semibold text-red-600'
                            }
                          >
                            {evalRes.relatedExperienceLabel}
                          </span>
                          ) · {job.requirements.requiredSkills.join(', ') || 'Sin requisitos específicos'} ·{' '}
                          <span className="font-mono font-semibold text-[#0C336B]">
                            Mínimo {jobMinPct}%
                          </span>
                        </div>
                        {job.requirements.mainFunctions &&
                          job.requirements.mainFunctions.length > 0 && (
                            <div className="text-[11px] text-slate-600">
                              <strong>Funciones principales:</strong>{' '}
                              {job.requirements.mainFunctions.join(' · ')}
                            </div>
                          )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!meetsThreshold && (
                        <button
                          type="button"
                          onClick={onOpenCvEditor}
                          className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 font-semibold hover:bg-amber-100 inline-flex items-center gap-1"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Completar CV
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isApplying}
                        onClick={() => setApplicationFormJob(job)}
                        className={`px-4 py-2 rounded-lg font-semibold transition-colors inline-flex items-center gap-1.5 disabled:opacity-60 ${
                          meetsThreshold
                            ? 'bg-[#0C336B] text-white hover:bg-[#0F7E8E]'
                            : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {isApplying ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-[#EAB021]" />
                        )}
                        Postularme (Llenar Solicitud RHR-01)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {applicationFormJob && (
        <EmploymentApplicationModal
          job={applicationFormJob}
          currentAccount={currentAccount}
          candidateCv={candidateCv}
          isSubmitting={applyingJobId === applicationFormJob.id}
          onCancel={() => setApplicationFormJob(null)}
          onSubmit={(completedForm) =>
            handleSubmitApplicationForm(applicationFormJob, completedForm)
          }
        />
      )}
    </div>
  );
};
