import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileText,
  GraduationCap,
  Loader2,
  Mail,
  MailCheck,
  MapPin,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  ApplicationStage,
  CandidateCvData,
  EducationLevel,
  EmploymentApplicationFormData,
  FollowUpEmailRecord,
  JobApplication,
  JobPosting,
  JobPostingStatus,
  JobWorkModality,
  ProvisionedAccount,
  RejectionEmailRecord,
} from '../../types/optimum';

import { createDefaultCandidateCv } from '../../data/accessSeed';
import { EmploymentApplicationModal } from '../EmploymentApplicationModal';
import {
  buildDefaultEmploymentForm,
  downloadEmploymentApplicationPdf,
} from '../../utils/employmentApplicationPdf';
import {
  analyzeCandidateExperienceForJob,
  calculateExperienceDuration,
  getExperienceFunctionsList,
  summarizeCvExperienceDurations,
} from '../../utils/experienceDuration';

const PROCESS_STAGES: ApplicationStage[] = [
  'Postulado',
  'Filtro IA / Revisión',
  'Evaluación Psicométrica',
  'Entrevista',
  'Oferta',
  'Contratado',
];

export const MINIMUM_ADVANCE_PERCENTAGE = 70;

export function getJobMinMatchPercentage(job?: JobPosting | null): number {
  const raw = job?.requirements?.minMatchPercentage;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.min(100, Math.max(0, Math.round(raw)));
  }
  return MINIMUM_ADVANCE_PERCENTAGE;
}

interface VacanciesPortalSectionProps {
  currentAccount: ProvisionedAccount;
  accounts: ProvisionedAccount[];
  cvProfiles?: Record<string, CandidateCvData>;
  jobPostings: JobPosting[];
  jobApplications: JobApplication[];
  candidateCv?: CandidateCvData;
  onCreateJob: (
    job: Omit<
      JobPosting,
      'id' | 'createdAt' | 'status' | 'createdByRole' | 'createdByAccountId' | 'createdByEmail'
    >
  ) => JobPosting;
  onUpdateJob: (jobId: string, updates: Partial<JobPosting>) => void;
  onApproveJob: (jobId: string) => void;
  onRejectJob: (jobId: string) => void;
  onToggleCloseJob: (jobId: string) => void;
  onDeleteJob: (jobId: string) => void;
  onApplyToJob: (
    job: JobPosting,
    employmentForm?: EmploymentApplicationFormData
  ) => Promise<JobApplication | null>;
  onAdvanceApplicationStage: (applicationId: string) => ApplicationStage | null;
  onDiscardApplication: (application: JobApplication) => Promise<RejectionEmailRecord>;
  onAutoEvaluateJobApplicants?: (
    job: JobPosting
  ) => Promise<{ approvedCount: number; discardedCount: number }>;
  onAutoEvaluateSingleApplication?: (
    application: JobApplication,
    job: JobPosting
  ) => Promise<JobApplication>;
  onSendFollowUp?: (application: JobApplication) => Promise<FollowUpEmailRecord>;
  onOpenCvEditor?: () => void;
}

const EDUCATION_RANK: Record<EducationLevel, number> = {
  Primaria: 1,
  Secundaria: 2,
  Bachiller: 3,
  'Estudios Universitarios': 4,
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function computeCandidateExperienceYears(cv: CandidateCvData): number {
  return summarizeCvExperienceDurations(cv.experiences).totalDecimalYears;
}

export function getCandidateHighestEducation(cv: CandidateCvData): {
  rank: number;
  label: string;
} {
  let highestRank = 0;
  let highestLabel = 'Sin formación registrada';

  cv.education.forEach((edu) => {
    const filled = edu.institution.trim().length > 0 || edu.degreeTitle.trim().length > 0;
    if (!filled) return;
    const rank = EDUCATION_RANK[edu.level] || 0;
    if (rank > highestRank) {
      highestRank = rank;
      highestLabel = edu.level;
    }
  });

  return { rank: highestRank, label: highestLabel };
}

export function evaluateCandidateEligibility(cv: CandidateCvData, job: JobPosting) {
  const { rank: candidateEduRank, label: highestEducationLabel } =
    getCandidateHighestEducation(cv);
  const requiredEduRank = EDUCATION_RANK[job.requirements.minEducationLevel];
  const educationMet = candidateEduRank >= requiredEduRank;

  const experienceAnalysis = analyzeCandidateExperienceForJob(cv, job);
  const candidateExperienceYears = experienceAnalysis.relatedDecimalYears;
  const totalExperienceYears = experienceAnalysis.totalDecimalYears;
  const experienceMet = experienceAnalysis.experienceMet;

  const candidateSkillsRaw = cv.technicalSkills
    .map((s) => s.name.trim())
    .filter(Boolean);
  const candidateSkillsNorm = candidateSkillsRaw.map(normalizeText);

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  job.requirements.requiredSkills.forEach((reqSkill) => {
    const reqNorm = normalizeText(reqSkill);
    if (!reqNorm) return;
    const found = candidateSkillsNorm.some(
      (candSkill) => candSkill.includes(reqNorm) || reqNorm.includes(candSkill)
    );
    if (found) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  });

  const skillsMet = missingSkills.length === 0;

  // Weighted requirement compliance percentage (30% Education, 35% Title-Related Experience, 35% Technical Skills)
  const eduPoints = educationMet
    ? 30
    : candidateEduRank > 0
      ? Math.round((candidateEduRank / Math.max(1, requiredEduRank)) * 20)
      : 0;

  const expPoints =
    job.requirements.minExperienceYears <= 0 || experienceMet
      ? 35
      : Math.round(
          (Math.min(candidateExperienceYears, job.requirements.minExperienceYears) /
            Math.max(1, job.requirements.minExperienceYears)) *
            35
        );

  const activeRequiredSkillsCount = job.requirements.requiredSkills.filter((s) => s.trim()).length;
  const skillPoints =
    activeRequiredSkillsCount === 0
      ? 35
      : Math.round((matchedSkills.length / activeRequiredSkillsCount) * 35);

  const matchPercentage = Math.min(100, Math.max(0, eduPoints + expPoints + skillPoints));
  const requiredMatchPercentage = getJobMinMatchPercentage(job);
  const meetsThreshold = matchPercentage >= requiredMatchPercentage;
  const eligible = meetsThreshold;

  return {
    eligible,
    meetsThreshold,
    requiredMatchPercentage,
    matchPercentage,
    breakdown: {
      eduPoints,
      expPoints,
      skillPoints,
    },
    highestEducationLabel,
    educationMet,
    candidateExperienceYears,
    totalExperienceYears,
    relatedExperienceLabel: experienceAnalysis.relatedLabel,
    totalExperienceLabel: experienceAnalysis.totalLabel,
    experienceAnalysis,
    experienceMet,
    matchedSkills,
    missingSkills,
    skillsMet,
  };
}

export const VacanciesPortalSection: React.FC<VacanciesPortalSectionProps> = ({
  currentAccount,
  accounts,
  cvProfiles = {},
  jobPostings,
  jobApplications,
  candidateCv,
  onCreateJob,
  onUpdateJob,
  onApproveJob,
  onRejectJob,
  onToggleCloseJob,
  onDeleteJob,
  onApplyToJob,
  onAdvanceApplicationStage,
  onDiscardApplication,
  onAutoEvaluateJobApplicants,
  onAutoEvaluateSingleApplication,
  onSendFollowUp,
  onOpenCvEditor,
}) => {
  const isMaster = currentAccount.role === 'master';
  const isCompany = currentAccount.role === 'company';
  const isCandidate = currentAccount.role === 'candidate';

  // Form state (Master & Company)
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [editingJob, setEditingJob] = useState<JobPosting | null>(null);
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState(
    isCompany ? currentAccount.organization : ''
  );
  const [department, setDepartment] = useState('');
  const [city, setCity] = useState(currentAccount.city || 'Tegucigalpa');
  const [country, setCountry] = useState(currentAccount.country || 'Honduras');
  const [modality, setModality] = useState<JobWorkModality>('Híbrido');
  const [salaryRange, setSalaryRange] = useState('');
  const [description, setDescription] = useState('');
  const [minEducationLevel, setMinEducationLevel] =
    useState<EducationLevel>('Estudios Universitarios');
  const [minExperienceYears, setMinExperienceYears] = useState<number>(2);
  const [skillsInput, setSkillsInput] = useState('Power BI, SQL Server, Excel');
  const [mainFunctions, setMainFunctions] = useState<string[]>([]);
  const [newFunctionInput, setNewFunctionInput] = useState('');
  const [minMatchPercentage, setMinMatchPercentage] = useState<number>(
    MINIMUM_ADVANCE_PERCENTAGE
  );
  const [additionalNotes, setAdditionalNotes] = useState('');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'Todas' | JobPostingStatus>('Todas');
  const [confirmDeleteJobId, setConfirmDeleteJobId] = useState<string | null>(null);
  const [viewingApplicantsJobId, setViewingApplicantsJobId] = useState<string | null>(null);
  const [confirmDiscardAppId, setConfirmDiscardAppId] = useState<string | null>(null);
  const [discardingAppId, setDiscardingAppId] = useState<string | null>(null);
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);
  const [applicationFormJob, setApplicationFormJob] = useState<JobPosting | null>(null);
  const [downloadingPdfAppId, setDownloadingPdfAppId] = useState<string | null>(null);
  const [autoEvaluatingAll, setAutoEvaluatingAll] = useState<boolean>(false);
  const [autoEvaluatingAppId, setAutoEvaluatingAppId] = useState<string | null>(null);
  const [previewEmailAppId, setPreviewEmailAppId] = useState<string | null>(null);
  const [sendingFollowUpAppId, setSendingFollowUpAppId] = useState<string | null>(null);
  const [expandedFollowUpAppId, setExpandedFollowUpAppId] = useState<string | null>(null);
  const [inspectedApplicant, setInspectedApplicant] = useState<{
    application: JobApplication;
    cv: CandidateCvData;
    account?: ProvisionedAccount;
    evalSummary: ReturnType<typeof evaluateCandidateEligibility>;
    matchPct: number;
  } | null>(null);

  // Candidate filters
  const [candSearch, setCandSearch] = useState('');
  const [candModality, setCandModality] = useState<'Todas' | JobWorkModality>('Todas');
  const [onlyEligible, setOnlyEligible] = useState<boolean>(false);

  const getCompanyLogo = (orgName: string): string | undefined => {
    const match = accounts.find(
      (a) =>
        a.role === 'company' &&
        a.organization.toLowerCase() === orgName.trim().toLowerCase()
    );
    return match?.logoUrl;
  };

  const companyOptions = useMemo(
    () =>
      Array.from(
        new Set(
          accounts
            .filter((a) => a.role === 'company')
            .map((a) => a.organization)
            .filter(Boolean)
        )
      ),
    [accounts]
  );

  const resetForm = () => {
    setEditingJob(null);
    setTitle('');
    setCompanyName(isCompany ? currentAccount.organization : companyOptions[0] || '');
    setDepartment('');
    setCity(currentAccount.city || 'Tegucigalpa');
    setCountry(currentAccount.country || 'Honduras');
    setModality('Híbrido');
    setSalaryRange('');
    setDescription('');
    setMinEducationLevel('Estudios Universitarios');
    setMinExperienceYears(2);
    setSkillsInput('');
    setMainFunctions([]);
    setNewFunctionInput('');
    setMinMatchPercentage(MINIMUM_ADVANCE_PERCENTAGE);
    setAdditionalNotes('');
  };

  const openNewJobForm = () => {
    resetForm();
    setShowCreateForm(true);
  };

  const openEditJobForm = (job: JobPosting) => {
    setEditingJob(job);
    setTitle(job.title);
    setCompanyName(job.companyName);
    setDepartment(job.department);
    setCity(job.city);
    setCountry(job.country);
    setModality(job.modality);
    setSalaryRange(job.salaryRange);
    setDescription(job.description);
    setMinEducationLevel(job.requirements.minEducationLevel);
    setMinExperienceYears(job.requirements.minExperienceYears);
    setSkillsInput(job.requirements.requiredSkills.join(', '));
    setMainFunctions(
      Array.isArray(job.requirements.mainFunctions) ? [...job.requirements.mainFunctions] : []
    );
    setNewFunctionInput('');
    setMinMatchPercentage(getJobMinMatchPercentage(job));
    setAdditionalNotes(job.requirements.additionalNotes || '');
    setShowCreateForm(true);
  };

  const handleAddMainFunction = () => {
    const trimmed = newFunctionInput.trim();
    if (!trimmed) return;
    setMainFunctions((prev) => [...prev, trimmed]);
    setNewFunctionInput('');
  };

  const handleUpdateMainFunction = (idx: number, value: string) => {
    setMainFunctions((prev) => prev.map((item, i) => (i === idx ? value : item)));
  };

  const handleRemoveMainFunction = (idx: number) => {
    setMainFunctions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveJob = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSkills = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedMainFunctions = [
      ...mainFunctions.map((fn) => fn.trim()).filter(Boolean),
      ...(newFunctionInput.trim() ? [newFunctionInput.trim()] : []),
    ];
    const normalizedMinMatch = Number.isFinite(Number(minMatchPercentage))
      ? Math.min(100, Math.max(0, Math.round(Number(minMatchPercentage))))
      : MINIMUM_ADVANCE_PERCENTAGE;

    const payload = {
      title: title.trim(),
      companyName: isCompany
        ? currentAccount.organization
        : companyName.trim() || 'Optimum Talent Corporativo',
      department: department.trim() || 'General',
      city: city.trim() || 'Tegucigalpa',
      country,
      modality,
      salaryRange: salaryRange.trim() || 'A convenir según perfil',
      description: description.trim(),
      requirements: {
        minEducationLevel,
        minExperienceYears: Math.max(0, Number(minExperienceYears) || 0),
        requiredSkills: parsedSkills,
        mainFunctions: cleanedMainFunctions,
        minMatchPercentage: normalizedMinMatch,
        additionalNotes: additionalNotes.trim(),
      },
    };

    if (editingJob) {
      onUpdateJob(editingJob.id, {
        ...payload,
        // If a company edits a rejected job, resubmit it for Master approval
        status:
          isCompany && editingJob.status === 'Rechazada'
            ? 'Pendiente de Aprobación'
            : editingJob.status,
      });
      setFeedback(`Oportunidad laboral "${payload.title}" actualizada correctamente.`);
    } else {
      const created = onCreateJob(payload);
      setFeedback(
        isMaster
          ? `Vacante "${created.title}" publicada en el portal para candidatos.`
          : `Vacante "${created.title}" enviada al Usuario Maestro para aprobación y publicación.`
      );
    }

    setShowCreateForm(false);
    resetForm();
  };

  const pendingJobs = useMemo(
    () => jobPostings.filter((j) => j.status === 'Pendiente de Aprobación'),
    [jobPostings]
  );

  const visibleAdminOrCompanyJobs = useMemo(() => {
    const base = isMaster
      ? jobPostings
      : jobPostings.filter(
          (j) =>
            j.createdByAccountId === currentAccount.id ||
            j.companyName.toLowerCase() === currentAccount.organization.toLowerCase()
        );
    if (statusFilter === 'Todas') return base;
    return base.filter((j) => j.status === statusFilter);
  }, [jobPostings, isMaster, currentAccount, statusFilter]);

  const publishedCandidateJobs = useMemo(() => {
    return jobPostings
      .filter((j) => j.status === 'Publicada')
      .filter((j) => {
        if (candModality !== 'Todas' && j.modality !== candModality) return false;
        if (candSearch.trim()) {
          const q = normalizeText(candSearch);
          const hay = normalizeText(
            `${j.title} ${j.companyName} ${j.city} ${j.requirements.requiredSkills.join(' ')}`
          );
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [jobPostings, candModality, candSearch]);

  const statusBadgeClass = (status: JobPostingStatus) => {
    switch (status) {
      case 'Publicada':
        return 'bg-[#F0FDF4] text-[#16A34A] border-emerald-200';
      case 'Pendiente de Aprobación':
        return 'bg-amber-50 text-[#B45309] border-amber-200';
      case 'Rechazada':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'Cerrada':
        return 'bg-slate-100 text-slate-600 border-slate-300';
    }
  };

  const viewingApplicantsJob = jobPostings.find((j) => j.id === viewingApplicantsJobId);
  const applicantsForViewedJob = viewingApplicantsJob
    ? jobApplications.filter((a) => a.jobId === viewingApplicantsJob.id)
    : [];

  /* =====================================================================
   * CANDIDATE VIEW: PUBLISHED JOBS + REAL-TIME ELIGIBILITY ENFORCEMENT
   * ===================================================================== */
  if (isCandidate && candidateCv) {
    const candidateExpYears = computeCandidateExperienceYears(candidateCv);
    const candidateEdu = getCandidateHighestEducation(candidateCv);
    const candidateSkillCount = candidateCv.technicalSkills.filter((s) => s.name.trim()).length;

    const evaluatedJobs = publishedCandidateJobs
      .map((job) => ({
        job,
        check: evaluateCandidateEligibility(candidateCv, job),
        alreadyApplied: jobApplications.find(
          (a) => a.jobId === job.id && a.candidateAccountId === currentAccount.id
        ),
      }))
      .filter((entry) => (!onlyEligible ? true : entry.check.eligible));

    return (
      <div className="space-y-6">
        {/* Candidate Readiness Bar */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0F7E8E]">
              Portal de Oportunidades Laborales · Validación por Requisitos Principales
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B]">
              Plazas Publicadas en Optimum Talent
            </h2>
            <p className="text-xs text-slate-600">
              La plataforma evalúa automáticamente el porcentaje de cumplimiento de tu CV frente a los requisitos de cada plaza (por defecto <strong>{MINIMUM_ADVANCE_PERCENTAGE}%</strong> o el porcentaje configurado por la empresa). Las postulaciones por debajo del mínimo configurado se descartan automáticamente con notificación por correo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs">
              <div className="text-slate-500">Tu Nivel Académico</div>
              <div className="font-bold text-[#0C336B]">{candidateEdu.label}</div>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs">
              <div className="text-slate-500">Experiencia</div>
              <div className="font-mono font-bold text-[#0C336B] tabular-nums">
                {candidateExpYears} años
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs">
              <div className="text-slate-500">Conocimientos</div>
              <div className="font-mono font-bold text-[#0F7E8E] tabular-nums">
                {candidateSkillCount} en CV
              </div>
            </div>
            {onOpenCvEditor && (
              <button
                type="button"
                onClick={onOpenCvEditor}
                className="px-4 py-2.5 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors"
              >
                Actualizar Mi CV
              </button>
            )}
          </div>
        </section>

        {feedback && (
          <div className="p-4 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Filter Bar */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={candSearch}
              onChange={(e) => setCandSearch(e.target.value)}
              placeholder="Buscar por puesto, empresa, ciudad o conocimiento técnico..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={candModality}
              onChange={(e) => setCandModality(e.target.value as 'Todas' | JobWorkModality)}
              className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Todas">Todas las modalidades</option>
              <option value="Presencial">Presencial</option>
              <option value="Híbrido">Híbrido</option>
              <option value="Remoto">Remoto</option>
            </select>

            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyEligible}
                onChange={(e) => setOnlyEligible(e.target.checked)}
                className="accent-[#0F7E8E] w-4 h-4"
              />
              <span className="font-semibold text-[#0C336B]">
                Solo plazas aptas ({publishedCandidateJobs.filter((j) => evaluateCandidateEligibility(candidateCv, j).meetsThreshold).length})
              </span>
            </label>
          </div>
        </section>

        {/* Vacancies Grid */}
        {evaluatedJobs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500 space-y-2">
            <p>No hay oportunidades laborales publicadas con los filtros actuales.</p>
            {onlyEligible && onOpenCvEditor && (
              <button
                type="button"
                onClick={onOpenCvEditor}
                className="px-4 py-2 rounded-lg bg-[#0C336B] text-white font-semibold"
              >
                Completar Mi CV para Desbloquear Más Plazas
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {evaluatedJobs.map(({ job, check, alreadyApplied }) => {
              const compLogo = getCompanyLogo(job.companyName);
              return (
              <article
                key={job.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {compLogo && (
                        <div className="w-11 h-11 rounded-lg border border-slate-200 bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          <img
                            src={compLogo}
                            alt={`Logo ${job.companyName}`}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                      <div>
                        <div className="text-xs font-semibold text-[#0F7E8E]">
                          {job.companyName} · {job.department}
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0C336B] mt-0.5">
                          {job.title}
                        </h3>
                        <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {job.city}, {job.country}
                          </span>
                          <span>· {job.modality}</span>
                          <span className="font-mono font-semibold text-[#0C336B]">
                            · {job.salaryRange}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-mono font-bold border ${
                          check.meetsThreshold
                            ? 'bg-[#F0FDF4] text-[#16A34A] border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {check.matchPercentage}% · {check.meetsThreshold ? `Apto (≥${check.requiredMatchPercentage}%)` : `Bajo ${check.requiredMatchPercentage}%`}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#0F7E8E]">
                      Objetivo del Puesto
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{job.description}</p>
                  </div>

                  {/* Main Requirements Checklist + Match Percentage Bar */}
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0C336B]">
                        Cumplimiento de Requisitos (Mínimo {check.requiredMatchPercentage}%):
                      </span>
                      <span
                        className={`font-mono font-bold ${
                          check.meetsThreshold ? 'text-[#16A34A]' : 'text-red-600'
                        }`}
                      >
                        {check.matchPercentage}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          check.meetsThreshold ? 'bg-[#16A34A]' : 'bg-red-500'
                        }`}
                        style={{ width: `${check.matchPercentage}%` }}
                      />
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {check.educationMet ? (
                          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                        )}
                        <span className="text-slate-700">
                          Formación mínima: <strong>{job.requirements.minEducationLevel}</strong>
                        </span>
                      </div>
                      <span
                        className={`font-mono text-[11px] ${
                          check.educationMet ? 'text-[#16A34A]' : 'text-red-600'
                        }`}
                      >
                        Tu CV: {check.highestEducationLabel}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {check.experienceMet ? (
                          <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                        )}
                        <span className="text-slate-700">
                          Exp. mínima relacionada al puesto:{' '}
                          <strong>{job.requirements.minExperienceYears} año(s)</strong>
                        </span>
                      </div>
                      <span
                        className={`font-mono text-[11px] text-right ${
                          check.experienceMet ? 'text-[#16A34A]' : 'text-red-600'
                        }`}
                      >
                        Afín: {check.relatedExperienceLabel}
                        {check.totalExperienceYears > check.candidateExperienceYears
                          ? ` (Total CV: ${check.totalExperienceYears}a)`
                          : ''}
                      </span>
                    </div>

                    {job.requirements.requiredSkills.length > 0 && (
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {check.skillsMet ? (
                            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                          )}
                          <span className="text-slate-700">
                            Conocimientos técnicos:{' '}
                            <strong>{job.requirements.requiredSkills.join(', ')}</strong>
                          </span>
                        </div>
                        {!check.skillsMet && (
                          <span className="text-[11px] text-red-600 text-right shrink-0">
                            Falta: {check.missingSkills.join(', ')}
                          </span>
                        )}
                      </div>
                    )}

                    {job.requirements.mainFunctions && job.requirements.mainFunctions.length > 0 && (
                      <div className="pt-2 border-t border-slate-200 space-y-1">
                        <div className="font-semibold text-[#0C336B]">
                          Funciones Principales del Puesto:
                        </div>
                        <ul className="list-disc list-inside space-y-0.5 text-slate-600">
                          {job.requirements.mainFunctions.map((fn, idx) => (
                            <li key={`${job.id}-fn-${idx}`}>{fn}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  {alreadyApplied ? (
                    alreadyApplied.status === 'Descartado' ? (
                      <div className="w-full p-3.5 rounded-lg bg-red-50/50 border border-red-200 text-xs space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-red-800 font-semibold">
                          <span>
                            Descartado
                            {typeof alreadyApplied.matchPercentage === 'number'
                              ? ` · Cumplimiento ${alreadyApplied.matchPercentage}% (Mín. ${check.requiredMatchPercentage}%)`
                              : ' · No seleccionado en esta ocasión'}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            {alreadyApplied.appliedAt}
                          </span>
                        </div>
                        {alreadyApplied.autoDecisionNote && (
                          <div className="text-[11px] text-red-700">
                            {alreadyApplied.autoDecisionNote}
                          </div>
                        )}
                        {alreadyApplied.rejectionEmail && (
                          <div className="p-3 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-600 whitespace-pre-line leading-relaxed">
                            <div className="font-semibold text-[#0C336B] mb-1">
                              Mensaje programado enviado a tu correo ({alreadyApplied.rejectionEmail.sentAt}):
                            </div>
                            {alreadyApplied.rejectionEmail.body}
                          </div>
                        )}
                        {alreadyApplied.employmentApplicationForm && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                downloadEmploymentApplicationPdf(
                                  alreadyApplied.employmentApplicationForm!,
                                  { jobTitle: job.title, companyName: job.companyName }
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[#0C336B] text-[11px] font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5 text-[#0F7E8E]" />
                              Descargar Mi Solicitud RHR-01 (PDF)
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="w-full p-3.5 rounded-lg bg-[#F0FDF4] border border-emerald-200 text-xs space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[#15803D] font-semibold">
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                            Postulado el {alreadyApplied.appliedAt} · Etapa: {alreadyApplied.status}
                            {typeof alreadyApplied.matchPercentage === 'number' && (
                              <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-emerald-200">
                                {alreadyApplied.matchPercentage}% Requisitos
                              </span>
                            )}
                          </span>
                          <span className="text-[11px] font-normal text-slate-600">
                            Publicada por:{' '}
                            <strong className="text-[#0C336B]">
                              {job.createdByRole === 'master'
                                ? `Usuario Maestro (${job.createdByEmail || 'optimuntalent@gmail.com'})`
                                : `${job.companyName} (${job.createdByEmail || 'Empresa'})`}
                            </strong>
                          </span>
                        </div>

                        {alreadyApplied.autoDecisionNote && (
                          <div className="text-[11px] text-[#15803D] bg-white/80 px-2.5 py-1.5 rounded border border-emerald-200">
                            {alreadyApplied.autoDecisionNote}
                          </div>
                        )}

                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-1">
                          {PROCESS_STAGES.map((stageName, sIdx) => {
                            const currentIdx = PROCESS_STAGES.indexOf(alreadyApplied.status);
                            const completedOrCurrent = sIdx <= currentIdx;
                            const isCurrent = sIdx === currentIdx;
                            return (
                              <div
                                key={stageName}
                                className={`px-1.5 py-1 rounded text-center text-[10px] font-semibold border ${
                                  isCurrent
                                    ? 'bg-[#0C336B] text-white border-[#0C336B]'
                                    : completedOrCurrent
                                      ? 'bg-white text-[#15803D] border-emerald-300'
                                      : 'bg-white/60 text-slate-400 border-slate-200'
                                }`}
                              >
                                {sIdx + 1}. {stageName}
                              </div>
                            );
                          })}
                        </div>

                        {onSendFollowUp && (
                          <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                            {(alreadyApplied.followUpMessages?.length || 0) > 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedFollowUpAppId(
                                    expandedFollowUpAppId === alreadyApplied.id
                                      ? null
                                      : alreadyApplied.id
                                  )
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-[#0C336B] text-[11px] font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                              >
                                <MailCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                                {expandedFollowUpAppId === alreadyApplied.id
                                  ? 'Ocultar Seguimientos'
                                  : `Seguimientos Enviados (${alreadyApplied.followUpMessages?.length})`}
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-600">
                                ¿Pendiente de respuesta? Envía aviso de disponibilidad.
                              </span>
                            )}
                            <button
                              type="button"
                              disabled={sendingFollowUpAppId === alreadyApplied.id}
                              onClick={async () => {
                                setSendingFollowUpAppId(alreadyApplied.id);
                                const rec = await onSendFollowUp(alreadyApplied);
                                setSendingFollowUpAppId(null);
                                setExpandedFollowUpAppId(alreadyApplied.id);
                                setFeedback(
                                  `Mensaje automático de seguimiento enviado a ${rec.toEmail} (${
                                    rec.recipientRole === 'master'
                                      ? 'Usuario Maestro'
                                      : 'Empresa Contratante'
                                  }).`
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#0C336B] text-white text-[11px] font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                            >
                              {sendingFollowUpAppId === alreadyApplied.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Send className="w-3.5 h-3.5 text-[#EAB021]" />
                              )}
                              Enviar Seguimiento Automático
                            </button>
                          </div>
                        )}

                        {expandedFollowUpAppId === alreadyApplied.id &&
                          alreadyApplied.followUpMessages &&
                          alreadyApplied.followUpMessages.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              {alreadyApplied.followUpMessages.map((msg) => (
                                <div
                                  key={msg.id}
                                  className="p-2.5 rounded-lg bg-white border border-emerald-200 text-[11px] text-slate-600 space-y-1"
                                >
                                  <div className="flex justify-between font-semibold text-[#0C336B]">
                                    <span>Para: {msg.toEmail}</span>
                                    <span className="font-mono text-slate-400">{msg.sentAt}</span>
                                  </div>
                                  <div className="whitespace-pre-line">{msg.body}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        {alreadyApplied.employmentApplicationForm && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                downloadEmploymentApplicationPdf(
                                  alreadyApplied.employmentApplicationForm!,
                                  { jobTitle: job.title, companyName: job.companyName }
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-[#0C336B] text-[11px] font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5 text-[#0F7E8E]" />
                              Descargar Mi Solicitud RHR-01 (PDF)
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  ) : (
                    <div className="w-full space-y-2">
                      {!check.meetsThreshold && (
                        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                          Tu cumplimiento actual es de <strong>{check.matchPercentage}%</strong> (mínimo requerido para avanzar: <strong>{check.requiredMatchPercentage}%</strong>). Si aplicas sin actualizar tu CV, la plataforma descartará la postulación automáticamente y enviará el mensaje programado.
                        </div>
                      )}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <button
                          type="button"
                          disabled={applyingJobId === job.id}
                          onClick={() => setApplicationFormJob(job)}
                          className={`flex-1 py-2.5 px-4 rounded-lg text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 ${
                            check.meetsThreshold
                              ? 'bg-[#0C336B] hover:bg-[#0F7E8E]'
                              : 'bg-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          {applyingJobId === job.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-[#EAB021]" />
                          )}
                          {check.meetsThreshold
                            ? `Aplicar y Completar Solicitud RHR-01 (${check.matchPercentage}% · Apto)`
                            : `Completar Solicitud RHR-01 (${check.matchPercentage}% · Evaluar ${check.requiredMatchPercentage}%)`}
                        </button>
                        {!check.meetsThreshold && onOpenCvEditor && (
                          <button
                            type="button"
                            onClick={onOpenCvEditor}
                            className="py-2.5 px-3.5 rounded-lg border border-[#0C336B] text-[#0C336B] text-xs font-semibold hover:bg-slate-50 whitespace-nowrap"
                          >
                            Mejorar Mi CV
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </article>
              );
            })}
          </div>
        )}

        {applicationFormJob && (
          <EmploymentApplicationModal
            job={applicationFormJob}
            currentAccount={currentAccount}
            candidateCv={candidateCv}
            isSubmitting={applyingJobId === applicationFormJob.id}
            onCancel={() => setApplicationFormJob(null)}
            onSubmit={async (completedForm) => {
              const targetJob = applicationFormJob;
              const targetMinPct = getJobMinMatchPercentage(targetJob);
              setApplyingJobId(targetJob.id);
              const result = await onApplyToJob(targetJob, completedForm);
              setApplyingJobId(null);
              setApplicationFormJob(null);
              if (result?.status === 'Descartado') {
                setFeedback(
                  `Solicitud de Empleo RHR-01 registrada y evaluada (${result.matchPercentage}% de requisitos, menor al mínimo de ${targetMinPct}%). La plataforma descartó automáticamente la postulación para "${targetJob.title}" y envió el mensaje programado a ${result.candidateEmail}.`
                );
              } else if (result) {
                setFeedback(
                  `¡Solicitud de Empleo RHR-01 enviada y avance aprobado! Cumpliste con el ${result.matchPercentage}% de los requisitos (mínimo ${targetMinPct}%) para "${targetJob.title}" y avanzaste a "${result.status}".`
                );
              }
            }}
          />
        )}
      </div>
    );
  }

  /* =====================================================================
   * MASTER & COMPANY VIEW: PUBLISH, DEFINE REQUIREMENTS, APPROVE & TRACK
   * ===================================================================== */
  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {isCompany && currentAccount.logoUrl && (
            <div className="w-12 h-12 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={currentAccount.logoUrl}
                alt={`Logo ${currentAccount.organization}`}
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F7E8E]">
              {isMaster ? <ShieldCheck className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
              {isMaster
                ? 'Portal Maestro de Vacantes & Aprobación Empresarial'
                : `Portal de Vacantes · ${currentAccount.organization}`}
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B]">
              {isMaster
                ? 'Publicación y Gobierno de Oportunidades Laborales'
                : 'Gestión de Vacantes Empresariales'}
            </h2>
            <p className="text-xs text-slate-600">
              {isMaster
                ? 'Publica vacantes directamente, define sus requisitos principales y aprueba las oportunidades laborales enviadas por las empresas clientes.'
                : 'Agrega nuevas oportunidades laborales con sus requisitos principales. El Perfil Maestro aprobará su publicación para que los candidatos puedan postularse.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-4 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-center">
            <div className="text-[11px] text-slate-500">Publicadas</div>
            <div className="font-mono text-lg font-bold text-[#16A34A] tabular-nums">
              {
                (isMaster ? jobPostings : visibleAdminOrCompanyJobs).filter(
                  (j) => j.status === 'Publicada'
                ).length
              }
            </div>
          </div>
          <div className="px-4 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-center">
            <div className="text-[11px] text-slate-500">Por Aprobar</div>
            <div className="font-mono text-lg font-bold text-[#D99B16] tabular-nums">
              {
                (isMaster ? jobPostings : visibleAdminOrCompanyJobs).filter(
                  (j) => j.status === 'Pendiente de Aprobación'
                ).length
              }
            </div>
          </div>
          <button
            type="button"
            onClick={openNewJobForm}
            className="px-4 py-2.5 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4 text-[#EAB021]" />
            {isMaster ? 'Publicar Nueva Vacante' : 'Agregar Oportunidad Laboral'}
          </button>
        </div>
      </section>

      {feedback && (
        <div className="p-4 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D] font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Cerrar">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Create / Edit Vacancy Modal (always immediately visible when editing published plazas) */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <section className="bg-white border border-slate-200 rounded-2xl max-w-[820px] w-full p-6 space-y-5 my-8 max-h-[92vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <div className="text-xs font-semibold text-[#0F7E8E]">
                {editingJob
                  ? 'Edición de Oportunidad Laboral'
                  : isMaster
                    ? 'Publicación Directa (Perfil Maestro)'
                    : 'Solicitud de Publicación (Requiere Aprobación Maestro)'}
              </div>
              <h3 className="font-display font-bold text-base text-[#0C336B]">
                {editingJob ? editingJob.title : 'Definir Plaza y Requisitos Principales'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(false);
                resetForm();
              }}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveJob} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Título de la Plaza *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Analista Contable Senior"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Empresa Contratante *
                </label>
                {isCompany ? (
                  <input
                    type="text"
                    disabled
                    value={currentAccount.organization}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-100 text-slate-600"
                  />
                ) : (
                  <input
                    type="text"
                    required
                    list="company-suggestions"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ej. Banco Atlántida Corporativo"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                )}
                <datalist id="company-suggestions">
                  {companyOptions.map((opt) => (
                    <option key={opt} value={opt} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Departamento</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Ej. Finanzas / TI / Operaciones"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ciudad *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">País</label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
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
                <label className="block font-semibold text-slate-700 mb-1">Modalidad</label>
                <select
                  value={modality}
                  onChange={(e) => setModality(e.target.value as JobWorkModality)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Presencial">Presencial</option>
                  <option value="Híbrido">Híbrido</option>
                  <option value="Remoto">Remoto</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Rango Salarial</label>
                <input
                  type="text"
                  value={salaryRange}
                  onChange={(e) => setSalaryRange(e.target.value)}
                  placeholder="Ej. L 30,000 - L 42,000"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Objetivo del Puesto *
              </label>
              <textarea
                rows={2}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe el objetivo general del puesto y su propósito en la empresa"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            {/* Requisitos Principales Box */}
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-4">
              <div className="font-bold text-[#0C336B] flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#0F7E8E]" />
                Requisitos Principales Obligatorios (Filtro automático para Candidatos)
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Formación Académica Mínima
                  </label>
                  <select
                    value={minEducationLevel}
                    onChange={(e) => setMinEducationLevel(e.target.value as EducationLevel)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Primaria">Primaria</option>
                    <option value="Secundaria">Secundaria</option>
                    <option value="Bachiller">Bachiller</option>
                    <option value="Estudios Universitarios">Estudios Universitarios</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Experiencia mínima
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={minExperienceYears}
                    onChange={(e) => setMinExperienceYears(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Conocimientos Técnicos Requeridos (separados por coma)
                  </label>
                  <input
                    type="text"
                    value={skillsInput}
                    onChange={(e) => setSkillsInput(e.target.value)}
                    placeholder="Ej. Excel, Power BI, SQL Server"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Porcentaje Mínimo de Cumplimiento del Perfil (%)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={minMatchPercentage}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setMinMatchPercentage(
                          Number.isNaN(val) ? 0 : Math.min(100, Math.max(0, val))
                        );
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono font-bold text-[#0C336B]"
                    />
                    <span className="text-xs font-mono font-semibold text-[#0F7E8E] shrink-0">
                      Default: {MINIMUM_ADVANCE_PERCENTAGE}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Define el puntaje mínimo que debe cumplir el candidato para avanzar automáticamente (por defecto {MINIMUM_ADVANCE_PERCENTAGE}%).
                  </p>
                </div>
              </div>

              {/* Funciones Principales una por una */}
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block font-semibold text-[#0C336B]">
                    Funciones Principales del Puesto (agregar una por una)
                  </label>
                  <span className="text-[11px] font-mono text-slate-500">
                    {mainFunctions.length} función(es) agregada(s)
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newFunctionInput}
                    onChange={(e) => setNewFunctionInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddMainFunction();
                      }
                    }}
                    placeholder="Ej. Elaborar conciliaciones contables y cierres fiscales mensuales"
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddMainFunction}
                    className="px-3.5 py-2 rounded-lg bg-[#0F7E8E] text-white font-semibold hover:bg-[#0C336B] transition-colors inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar Función
                  </button>
                </div>

                {mainFunctions.length > 0 && (
                  <div className="space-y-2">
                    {mainFunctions.map((fn, idx) => (
                      <div key={`main-fn-${idx}`} className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-md bg-white border border-slate-200 text-[11px] font-mono font-bold text-[#0C336B] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={fn}
                          onChange={(e) => handleUpdateMainFunction(idx, e.target.value)}
                          className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveMainFunction(idx)}
                          title="Quitar función"
                          className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  resetForm();
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#0C336B] text-white font-semibold hover:bg-[#0F7E8E]"
              >
                {editingJob
                  ? 'Guardar Cambios de la Plaza'
                  : isMaster
                    ? 'Publicar Vacante Ahora'
                    : 'Enviar Vacante para Aprobación'}
              </button>
            </div>
          </form>
          </section>
        </div>
      )}

      {/* MASTER ONLY: APPROVAL QUEUE FOR COMPANY-SUBMITTED VACANCIES */}
      {isMaster && pendingJobs.length > 0 && (
        <section className="bg-white border border-amber-300 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-amber-200">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#D99B16]" />
              <div>
                <h3 className="font-display font-bold text-base text-[#0C336B]">
                  Vacantes Enviadas por Empresas Pendientes de Aprobación
                </h3>
                <p className="text-xs text-slate-600">
                  Revisa los requisitos principales definidos por la empresa y aprueba su publicación
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-[#B45309]">
              {pendingJobs.length} pendiente(s)
            </span>
          </div>

          <div className="space-y-3">
            {pendingJobs.map((job) => (
              <div
                key={job.id}
                className="p-4 rounded-xl bg-amber-50/40 border border-amber-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-bold text-sm text-[#0C336B]">
                    {job.title} · <span className="text-[#0F7E8E]">{job.companyName}</span>
                  </div>
                  <div className="text-slate-600">
                    {job.city}, {job.country} · {job.modality} · {job.salaryRange} · Enviada por{' '}
                    <span className="font-mono">{job.createdByEmail}</span>
                  </div>
                  <div className="text-slate-700 pt-1">
                    <strong>Objetivo del puesto:</strong> {job.description}
                  </div>
                  <div className="text-slate-700">
                    <strong>Requisitos principales:</strong> {job.requirements.minEducationLevel} ·{' '}
                    {job.requirements.minExperienceYears} año(s) exp. afín al título ·{' '}
                    {job.requirements.requiredSkills.join(', ') || 'Sin skills específicos'} ·{' '}
                    <span className="font-mono font-semibold text-[#0C336B]">
                      Cumplimiento mín.: {getJobMinMatchPercentage(job)}%
                    </span>
                  </div>
                  {job.requirements.mainFunctions && job.requirements.mainFunctions.length > 0 && (
                    <div className="text-slate-600">
                      <strong>Funciones principales ({job.requirements.mainFunctions.length}):</strong>{' '}
                      {job.requirements.mainFunctions.join(' · ')}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditJobForm(job)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-[#0C336B] font-semibold hover:bg-slate-50"
                  >
                    Editar Requisitos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRejectJob(job.id);
                      setFeedback(`Vacante "${job.title}" marcada como Rechazada.`);
                    }}
                    className="px-3 py-2 rounded-lg border border-red-200 bg-white text-red-700 font-semibold hover:bg-red-50"
                  >
                    Rechazar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApproveJob(job.id);
                      setFeedback(
                        `Vacante "${job.title}" de ${job.companyName} aprobada y publicada para candidatos.`
                      );
                    }}
                    className="px-4 py-2 rounded-lg bg-[#16A34A] text-white font-semibold hover:bg-emerald-700"
                  >
                    Aprobar y Publicar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* APPLICANTS INSPECTOR DRAWER/CARD */}
      {viewingApplicantsJob && (() => {
        const viewedJobThreshold = getJobMinMatchPercentage(viewingApplicantsJob);
        return (
        <section className="bg-white border border-[#0F7E8E] rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <div className="text-xs font-semibold text-[#0F7E8E]">
                Seguimiento por Etapas &amp; Evaluación Automática (Mínimo {viewedJobThreshold}%) · {applicantsForViewedJob.length} postulante(s)
              </div>
              <h3 className="font-display font-bold text-base text-[#0C336B]">
                {viewingApplicantsJob.title} · {viewingApplicantsJob.companyName}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onAutoEvaluateJobApplicants && applicantsForViewedJob.length > 0 && (
                <button
                  type="button"
                  disabled={autoEvaluatingAll}
                  onClick={async () => {
                    setAutoEvaluatingAll(true);
                    const summary = await onAutoEvaluateJobApplicants(viewingApplicantsJob);
                    setAutoEvaluatingAll(false);
                    setFeedback(
                      `Evaluación automática completada (Regla ${viewedJobThreshold}%): ${summary.approvedCount} candidato(s) aprobado(s) para avanzar y ${summary.discardedCount} descartado(s) automáticamente con envío de correo programado.`
                    );
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {autoEvaluatingAll ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-[#EAB021]" />
                  )}
                  Evaluar Automáticamente (Mín. {viewedJobThreshold}%)
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewingApplicantsJobId(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar postulantes"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {applicantsForViewedJob.length === 0 ? (
            <p className="text-xs text-slate-500">
              Aún no se han recibido postulaciones de candidatos en esta vacante.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              {applicantsForViewedJob.map((app) => {
                const currentStageIdx = PROCESS_STAGES.indexOf(app.status);
                const nextStage =
                  currentStageIdx !== -1 && currentStageIdx < PROCESS_STAGES.length - 1
                    ? PROCESS_STAGES[currentStageIdx + 1]
                    : null;
                const isDiscarded = app.status === 'Descartado';
                const isConfirmingDiscard = confirmDiscardAppId === app.id;
                const isDiscardingNow = discardingAppId === app.id;
                const showEmailPreview = previewEmailAppId === app.id;

                const candAcc = accounts.find((a) => a.id === app.candidateAccountId);
                const candCv =
                  cvProfiles[app.candidateAccountId] ||
                  createDefaultCandidateCv(
                    candAcc || {
                      fullName: app.candidateName,
                      email: app.candidateEmail,
                      city: app.candidateCity,
                    }
                  );
                const liveEval = evaluateCandidateEligibility(candCv, viewingApplicantsJob);
                const pct =
                  typeof app.matchPercentage === 'number'
                    ? app.matchPercentage
                    : liveEval.matchPercentage;
                const meetsThreshold = pct >= viewedJobThreshold;

                const candInitials = (candCv.general.fullName || app.candidateName)
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || '')
                  .join('');

                return (
                  <div
                    key={app.id}
                    className={`p-4 rounded-xl border space-y-3 ${
                      isDiscarded
                        ? 'bg-red-50/30 border-red-200'
                        : 'bg-[#F8FAFC] border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 mt-0.5">
                          {candCv.general.photoUrl ? (
                            <img
                              src={candCv.general.photoUrl}
                              alt={app.candidateName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="font-display font-bold text-xs text-[#0C336B]">
                              {candInitials || 'CV'}
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#0C336B]">
                              {candCv.general.fullName || app.candidateName}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded border text-[11px] font-mono font-bold ${
                                meetsThreshold
                                  ? 'bg-[#F0FDF4] text-[#16A34A] border-emerald-200'
                                  : 'bg-red-50 text-red-700 border-red-200'
                              }`}
                            >
                              {pct}% Requisitos ({meetsThreshold ? `Aprobado ≥${viewedJobThreshold}%` : `Bajo ${viewedJobThreshold}%`})
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                isDiscarded
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : app.status === 'Contratado'
                                    ? 'bg-[#F0FDF4] text-[#16A34A] border-emerald-200'
                                    : 'bg-teal-50 text-[#0F7E8E] border-teal-200'
                              }`}
                            >
                              Etapa: {app.status}
                            </span>
                          </div>
                          <div className="text-slate-600 mt-0.5">
                            {app.candidateEmail} · {candCv.general.city || app.candidateCity}
                            {candCv.general.phone ? ` · ${candCv.general.phone}` : ''}
                            {candCv.general.availability ? ` · ${candCv.general.availability}` : ''} · Aplicó el{' '}
                            <span className="font-mono">{app.appliedAt}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">
                            Desglose: Formación <strong>{liveEval.breakdown.eduPoints}/30%</strong> · Exp. afín al título{' '}
                            <strong>
                              {liveEval.relatedExperienceLabel} ({liveEval.experienceMet ? 'Cumple' : 'No cumple'} mín. {viewingApplicantsJob.requirements.minExperienceYears}a · {liveEval.breakdown.expPoints}/35%)
                            </strong>{' '}
                            · Conocimientos <strong>{liveEval.breakdown.skillPoints}/35%</strong>
                          </div>
                          {app.autoDecisionNote && (
                            <div
                              className={`text-[11px] mt-1 font-medium ${
                                isDiscarded ? 'text-red-700' : 'text-[#15803D]'
                              }`}
                            >
                              {app.autoDecisionNote}
                            </div>
                          )}
                          {app.advanceNotifications && app.advanceNotifications.length > 0 && (
                            <div className="text-[11px] mt-1 text-[#0F7E8E] font-semibold">
                              Última notificación de avance enviada por Plataforma, Correo ({app.advanceNotifications[0].emailTo}) y WhatsApp ({app.advanceNotifications[0].whatsappTo}) · {app.advanceNotifications[0].sentAt}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setInspectedApplicant({
                              application: app,
                              cv: candCv,
                              account: candAcc,
                              evalSummary: liveEval,
                              matchPct: pct,
                            })
                          }
                          className="px-3 py-2 rounded-lg border border-[#0C336B] bg-white text-[#0C336B] font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-[#0F7E8E]" />
                          Ver Perfil / CV
                        </button>
                        <button
                          type="button"
                          disabled={downloadingPdfAppId === app.id}
                          onClick={async () => {
                            setDownloadingPdfAppId(app.id);
                            const docForm =
                              app.employmentApplicationForm ||
                              buildDefaultEmploymentForm(candCv, candAcc);
                            await downloadEmploymentApplicationPdf(docForm, {
                              jobTitle: viewingApplicantsJob.title,
                              companyName: viewingApplicantsJob.companyName,
                            });
                            setDownloadingPdfAppId(null);
                          }}
                          className="px-3 py-2 rounded-lg border border-[#0F7E8E] bg-white text-[#0F7E8E] font-semibold hover:bg-teal-50 transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                        >
                          {downloadingPdfAppId === app.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          Descargar Solicitud PDF
                        </button>
                        {!isDiscarded && onAutoEvaluateSingleApplication && (app.status === 'Postulado' || !meetsThreshold) && (
                          <button
                            type="button"
                            disabled={autoEvaluatingAppId === app.id}
                            onClick={async () => {
                              setAutoEvaluatingAppId(app.id);
                              const updated = await onAutoEvaluateSingleApplication(
                                app,
                                viewingApplicantsJob
                              );
                              setAutoEvaluatingAppId(null);
                              if (updated.status === 'Descartado') {
                                setPreviewEmailAppId(app.id);
                                setFeedback(
                                  `${app.candidateName} obtuvo ${updated.matchPercentage}% (<${viewedJobThreshold}%). Descartado automáticamente y correo programado enviado a ${updated.candidateEmail}.`
                                );
                              } else {
                                setFeedback(
                                  `${app.candidateName} cumple con el ${updated.matchPercentage}% (≥${viewedJobThreshold}%). Aprobado automáticamente a "${updated.status}". Notificación enviada por Plataforma, Correo y WhatsApp.`
                                );
                              }
                            }}
                            className="px-3 py-2 rounded-lg bg-[#0C336B] text-white font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                          >
                            {autoEvaluatingAppId === app.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ShieldCheck className="w-3.5 h-3.5 text-[#EAB021]" />
                            )}
                            {meetsThreshold
                              ? `Validar ${viewedJobThreshold}% y Avanzar`
                              : `Descartar por <${viewedJobThreshold}% y Enviar Correo`}
                          </button>
                        )}

                        {!isDiscarded && nextStage && meetsThreshold && (
                          <button
                            type="button"
                            onClick={() => {
                              const advanced = onAdvanceApplicationStage(app.id);
                              if (advanced) {
                                setFeedback(
                                  `Avance aprobado (${pct}% requisitos): ${app.candidateName} pasó a la etapa "${advanced}". Notificación automática enviada por Plataforma, Correo y WhatsApp.`
                                );
                              }
                            }}
                            className="px-3.5 py-2 rounded-lg bg-[#0F7E8E] text-white font-semibold hover:bg-[#0C336B] transition-colors inline-flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#EAB021]" />
                            Aprobar Avance
                            <ArrowRight className="w-3.5 h-3.5" />
                            <span>{nextStage}</span>
                          </button>
                        )}

                        {!isDiscarded && nextStage && !meetsThreshold && (
                          <span className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 font-semibold">
                            Bloqueado para avanzar (&lt;{viewedJobThreshold}%)
                          </span>
                        )}

                        {!isDiscarded &&
                          (isConfirmingDiscard ? (
                            <div className="inline-flex items-center gap-1.5 bg-white p-1 rounded-lg border border-red-200">
                              <button
                                type="button"
                                disabled={isDiscardingNow}
                                onClick={async () => {
                                  setDiscardingAppId(app.id);
                                  const emailRec = await onDiscardApplication(app);
                                  setDiscardingAppId(null);
                                  setConfirmDiscardAppId(null);
                                  setPreviewEmailAppId(app.id);
                                  setFeedback(
                                    `Postulante ${app.candidateName} descartado. Correo automático de agradecimiento enviado a ${emailRec.toEmail}.`
                                  );
                                }}
                                className="px-3 py-1.5 rounded-md bg-red-600 text-white font-semibold hover:bg-red-700 inline-flex items-center gap-1.5 disabled:opacity-60"
                              >
                                {isDiscardingNow ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <MailCheck className="w-3.5 h-3.5" />
                                )}
                                Confirmar y Enviar Correo
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDiscardAppId(null)}
                                className="px-2.5 py-1.5 rounded-md border border-slate-300 text-slate-600 font-semibold hover:bg-slate-50"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDiscardAppId(app.id)}
                              className="px-3 py-2 rounded-lg border border-red-200 bg-white text-red-700 font-semibold hover:bg-red-50 inline-flex items-center gap-1.5"
                            >
                              <UserX className="w-3.5 h-3.5" />
                              Descartar
                            </button>
                          ))}

                        {isDiscarded && app.rejectionEmail && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewEmailAppId(showEmailPreview ? null : app.id)
                            }
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[#0C336B] font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
                          >
                            <MailCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                            {showEmailPreview ? 'Ocultar Correo' : 'Ver Correo Enviado'}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 6-Stage Process Stepper */}
                    {!isDiscarded && (
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5 pt-1">
                        {PROCESS_STAGES.map((stageName, sIdx) => {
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
                                    : 'bg-white text-slate-400 border-slate-200'
                              }`}
                            >
                              {sIdx + 1}. {stageName}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Sent Rejection Email Preview */}
                    {isDiscarded && app.rejectionEmail && showEmailPreview && (
                      <div className="p-4 rounded-lg bg-white border border-slate-200 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                          <div className="font-semibold text-[#0C336B] flex items-center gap-1.5">
                            <MailCheck className="w-4 h-4 text-[#16A34A]" />
                            Correo Electrónico Enviado Automáticamente a{' '}
                            <span className="font-mono text-[#0F7E8E]">
                              {app.rejectionEmail.toEmail}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] text-slate-400">
                            {app.rejectionEmail.sentAt}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-700">
                          <strong>Asunto:</strong> {app.rejectionEmail.subject}
                        </div>
                        <div className="text-[11px] text-slate-600 whitespace-pre-line leading-relaxed bg-[#F8FAFC] p-3 rounded border border-slate-200">
                          {app.rejectionEmail.body}
                        </div>
                      </div>
                    )}

                    {/* Follow-up messages sent by Candidate */}
                    {app.followUpMessages && app.followUpMessages.length > 0 && (
                      <div className="p-3.5 rounded-lg bg-white border border-teal-200 space-y-2">
                        <div className="text-[11px] font-bold text-[#0F7E8E] flex items-center gap-1.5">
                          <MailCheck className="w-3.5 h-3.5" />
                          Mensajes de Seguimiento del Candidato ({app.followUpMessages.length})
                        </div>
                        <div className="space-y-2">
                          {app.followUpMessages.map((msg) => (
                            <div
                              key={msg.id}
                              className="p-2.5 rounded bg-[#F8FAFC] border border-slate-200 text-[11px] text-slate-600 space-y-1"
                            >
                              <div className="flex flex-wrap justify-between gap-2 text-[#0C336B] font-semibold">
                                <span>
                                  Para: {msg.toName} ({msg.toEmail})
                                </span>
                                <span className="font-mono text-slate-400">{msg.sentAt}</span>
                              </div>
                              <div className="whitespace-pre-line">{msg.body}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
        );
      })()}

      {/* VACANCY CATALOG */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#0F7E8E]" />
            <h3 className="font-display font-bold text-base text-[#0C336B]">
              {isMaster ? 'Todas las Oportunidades Laborales' : 'Oportunidades de Mi Empresa'}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['Todas', 'Publicada', 'Pendiente de Aprobación', 'Cerrada', 'Rechazada'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                    statusFilter === st ? 'bg-white text-[#0C336B] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {visibleAdminOrCompanyJobs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No hay vacantes en esta categoría.
            </div>
          ) : (
            visibleAdminOrCompanyJobs.map((job) => {
              const appCount = jobApplications.filter((a) => a.jobId === job.id).length;
              const isConfirmingDel = confirmDeleteJobId === job.id;
              const compLogo = getCompanyLogo(job.companyName);
              return (
                <div
                  key={job.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-start gap-3 flex-1">
                    {compLogo && (
                      <div className="w-10 h-10 rounded-lg border border-slate-200 bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden mt-0.5">
                        <img
                          src={compLogo}
                          alt={`Logo ${job.companyName}`}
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
                          className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${statusBadgeClass(
                            job.status
                          )}`}
                        >
                          {job.status}
                        </span>
                      </div>
                      <div className="text-slate-600">
                        <strong className="text-[#0F7E8E]">{job.companyName}</strong> · {job.city},{' '}
                        {job.country} · {job.modality} · {job.salaryRange}
                      </div>
                      <div className="text-slate-700">
                        <strong>Objetivo del puesto:</strong> {job.description}
                      </div>
                      <div className="text-slate-700">
                        <strong>Requisitos principales:</strong> {job.requirements.minEducationLevel}{' '}
                        · {job.requirements.minExperienceYears} año(s) exp. afín al título · Skills:{' '}
                        {job.requirements.requiredSkills.join(', ') || 'Abierto'} ·{' '}
                        <span className="font-mono font-semibold text-[#0C336B]">
                          Mín. cumplimiento: {getJobMinMatchPercentage(job)}%
                        </span>
                      </div>
                      {job.requirements.mainFunctions && job.requirements.mainFunctions.length > 0 && (
                        <div className="text-slate-600">
                          <strong>Funciones principales ({job.requirements.mainFunctions.length}):</strong>{' '}
                          {job.requirements.mainFunctions.join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewingApplicantsJobId(job.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-300 text-[#0C336B] font-semibold hover:bg-slate-100 inline-flex items-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5 text-[#0F7E8E]" />
                      Postulantes ({appCount})
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditJobForm(job)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-[#0C336B] font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {job.status === 'Publicada' ? 'Editar Plaza' : 'Editar'}
                    </button>

                    {isMaster && job.status === 'Pendiente de Aprobación' && (
                      <button
                        type="button"
                        onClick={() => {
                          onApproveJob(job.id);
                          setFeedback(`Vacante "${job.title}" aprobada y publicada.`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#16A34A] text-white font-semibold hover:bg-emerald-700"
                      >
                        Aprobar
                      </button>
                    )}

                    {isMaster &&
                      (job.status === 'Publicada' || job.status === 'Cerrada') && (
                        <button
                          type="button"
                          onClick={() => onToggleCloseJob(job.id)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                        >
                          {job.status === 'Publicada' ? 'Cerrar' : 'Reabrir'}
                        </button>
                      )}

                    {isMaster &&
                      (isConfirmingDel ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteJob(job.id);
                              setConfirmDeleteJobId(null);
                              setFeedback(`Vacante "${job.title}" eliminada.`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white font-semibold"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteJobId(null)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteJobId(job.id)}
                          title="Eliminar vacante"
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* CANDIDATE FULL PROFILE & CV MODAL */}
      {inspectedApplicant && (() => {
        const { application, cv, account, evalSummary, matchPct } = inspectedApplicant;
        const fullName = cv.general.fullName.trim() || application.candidateName;
        const currentExp = cv.experiences.find((e) => e.isCurrent && (e.position.trim() || e.company.trim()));
        const latestExp = cv.experiences.find((e) => e.position.trim() || e.company.trim());
        const headline =
          currentExp?.position.trim() ||
          latestExp?.position.trim() ||
          account?.organization ||
          'Profesional Postulado';
        const initials = fullName
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('');
        const filledExperiences = cv.experiences.filter((e) => e.company.trim() || e.position.trim());
        const filledEducation = cv.education.filter((ed) => ed.institution.trim() || ed.degreeTitle.trim());
        const filledSkills = cv.technicalSkills.filter((sk) => sk.name.trim());
        const filledRefs = cv.references.filter((r) => r.supervisorName.trim() || r.company.trim());
        const requiredPct = evalSummary.requiredMatchPercentage;
        const meetsThreshold = matchPct >= requiredPct;

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-[840px] w-full p-6 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-xl bg-[#F8FAFC] border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {cv.general.photoUrl ? (
                      <img
                        src={cv.general.photoUrl}
                        alt={fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display font-bold text-lg text-[#0C336B]">
                        {initials || 'CV'}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-bold text-[#0C336B]">
                        {fullName}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-mono font-bold ${
                          meetsThreshold
                            ? 'bg-[#F0FDF4] text-[#15803D] border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {matchPct}% Requisitos ({meetsThreshold ? `Apto ≥${requiredPct}%` : `Bajo ${requiredPct}%`})
                      </span>
                      <span className="px-2 py-0.5 rounded border border-teal-200 bg-teal-50 text-[11px] font-semibold text-[#0F7E8E]">
                        Etapa: {application.status}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#0F7E8E]">{headline}</div>
                    <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#0F7E8E]" />
                        {cv.general.city || application.candidateCity}
                        {account?.country ? `, ${account.country}` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-[#0F7E8E]" />
                        {cv.general.email || application.candidateEmail}
                      </span>
                      {cv.general.phone && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="w-3.5 h-3.5 text-[#0F7E8E]" />
                          {cv.general.phone}
                        </span>
                      )}
                      {cv.general.nationalId && (
                        <span className="font-mono">DNI: {cv.general.nationalId}</span>
                      )}
                    </div>
                    {cv.general.availability && (
                      <div className="text-xs font-semibold text-[#16A34A]">
                        Disponibilidad: {cv.general.availability}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setInspectedApplicant(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                  aria-label="Cerrar perfil del candidato"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Vacancy Compatibility Breakdown */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="text-slate-500">Formación Académica</div>
                  <div className="font-bold text-[#0C336B] mt-0.5">
                    {evalSummary.highestEducationLabel} ({evalSummary.breakdown.eduPoints}/30%)
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">
                    Exp. Relacionada a "{evalSummary.experienceAnalysis.jobTitle}"
                  </div>
                  <div
                    className={`font-bold mt-0.5 ${
                      evalSummary.experienceMet ? 'text-[#15803D]' : 'text-red-700'
                    }`}
                  >
                    {evalSummary.relatedExperienceLabel} ({evalSummary.experienceMet ? 'Cumple' : 'No cumple'} mín. {evalSummary.experienceAnalysis.minRequiredYears}a · {evalSummary.breakdown.expPoints}/35%)
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Total en CV: {evalSummary.totalExperienceLabel}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Conocimientos Técnicos</div>
                  <div className="font-bold text-[#0C336B] mt-0.5">
                    {evalSummary.matchedSkills.length} coincidencia(s) ({evalSummary.breakdown.skillPoints}/35%)
                  </div>
                </div>
              </div>

              {/* Completed RHR-01 Employment Application Document Summary */}
              {(() => {
                const rhrForm =
                  application.employmentApplicationForm ||
                  buildDefaultEmploymentForm(cv, account);
                return (
                  <div className="p-4 rounded-xl bg-teal-50/40 border border-teal-200 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-display font-bold text-sm text-[#0C336B] flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[#0F7E8E]" />
                        Solicitud de Empleo (Código: RHR-01)
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadEmploymentApplicationPdf(rhrForm, {
                            jobTitle: application.jobTitle,
                            companyName: application.companyName,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#0F7E8E] text-white font-semibold hover:bg-[#0C336B] transition-colors inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Descargar PDF RHR-01
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <div className="text-slate-500 text-[11px]">Pretensión Salarial</div>
                        <div className="font-bold text-[#0C336B]">{rhrForm.salaryExpectation || 'No especificada'}</div>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <div className="text-slate-500 text-[11px]">Disponibilidad</div>
                        <div className="font-bold text-[#16A34A]">{rhrForm.availability || 'No especificada'}</div>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <div className="text-slate-500 text-[11px]">¿Laborando actualmente?</div>
                        <div className="font-bold text-[#0C336B]">{rhrForm.currentlyWorking}</div>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <div className="text-slate-500 text-[11px]">¿Dispuesto a prueba técnica?</div>
                        <div className="font-bold text-[#0C336B]">{rhrForm.willingToTakeTechnicalTest}</div>
                      </div>
                    </div>
                    {rhrForm.homeAddress && (
                      <div className="text-slate-700">
                        <strong>Domicilio actual:</strong> {rhrForm.homeAddress}
                      </div>
                    )}
                    {rhrForm.greatestAchievementAndImpact && (
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-0.5">
                        <div className="font-semibold text-[#0C336B]">Mayor logro e impacto en la organización:</div>
                        <p className="text-slate-700 leading-relaxed">{rhrForm.greatestAchievementAndImpact}</p>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {rhrForm.mainStrengths && (
                        <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                          <div className="font-semibold text-[#0C336B]">Principales fortalezas:</div>
                          <p className="text-slate-700 mt-0.5">{rhrForm.mainStrengths}</p>
                        </div>
                      )}
                      {rhrForm.improvementOpportunities && (
                        <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                          <div className="font-semibold text-[#0C336B]">Oportunidades de mejora:</div>
                          <p className="text-slate-700 mt-0.5">{rhrForm.improvementOpportunities}</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Work Experience */}
              <div className="space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display font-bold text-sm text-[#0C336B] flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-[#0F7E8E]" />
                    Experiencia Laboral ({filledExperiences.length})
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#0F7E8E]">
                    Total CV: {evalSummary.totalExperienceLabel} · Relacionada al puesto: {evalSummary.relatedExperienceLabel}
                  </span>
                </div>
                {filledExperiences.length === 0 ? (
                  <p className="text-slate-500">Sin experiencia laboral registrada en el CV.</p>
                ) : (
                  <div className="space-y-2.5">
                    {filledExperiences.map((exp) => {
                      const expDur = calculateExperienceDuration(
                        exp.startDate,
                        exp.endDate,
                        exp.isCurrent
                      );
                      const analyzedMatch = evalSummary.experienceAnalysis.analyzedExperiences.find(
                        (entry) => entry.experience.id === exp.id
                      );
                      const isRelated = analyzedMatch?.isRelatedToTitle ?? false;
                      return (
                      <div
                        key={exp.id}
                        className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1.5"
                      >
                        <div className="flex flex-wrap justify-between items-center gap-2">
                          <div className="font-bold text-sm text-[#0C336B]">
                            {exp.position || 'Puesto'} ·{' '}
                            <span className="text-[#0F7E8E]">{exp.company || 'Empresa'}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] text-slate-500">
                              {exp.startDate || 'Inicio'} —{' '}
                              {exp.isCurrent ? 'Empleo Actual' : exp.endDate || 'Fin'}
                            </span>
                            {expDur.hasValidDates && (
                              <span className="px-2 py-0.5 rounded border border-teal-200 bg-white font-mono text-[11px] font-bold text-[#0F7E8E]">
                                {expDur.label}
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                isRelated
                                  ? 'bg-[#F0FDF4] text-[#15803D] border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {isRelated ? 'Afín al título' : 'No relacionada al título'}
                            </span>
                          </div>
                        </div>
                        {getExperienceFunctionsList(exp).length > 0 && (
                          <ul className="list-disc list-inside space-y-0.5 text-slate-700 leading-relaxed">
                            {getExperienceFunctionsList(exp).map((fn, fnIdx) => (
                              <li key={`${exp.id}-insp-fn-${fnIdx}`}>{fn}</li>
                            ))}
                          </ul>
                        )}
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-0.5">
                          {exp.lastSalary && (
                            <span>
                              <strong>Último salario:</strong> {exp.lastSalary}
                            </span>
                          )}
                          {!exp.isCurrent && exp.exitReason && (
                            <span>
                              <strong>Motivo de salida:</strong> {exp.exitReason}
                            </span>
                          )}
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Academic Education */}
              <div className="space-y-2.5 text-xs">
                <div className="font-display font-bold text-sm text-[#0C336B] flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#0F7E8E]" />
                  Formación Académica ({filledEducation.length})
                </div>
                {filledEducation.length === 0 ? (
                  <p className="text-slate-500">Sin registros académicos completados en el CV.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filledEducation.map((ed) => (
                      <div
                        key={ed.id}
                        className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-0.5"
                      >
                        <div className="text-[11px] font-semibold text-[#0F7E8E]">{ed.level}</div>
                        <div className="font-bold text-[#0C336B]">{ed.degreeTitle || ed.level}</div>
                        <div className="text-slate-600">{ed.institution}</div>
                        {(ed.startYear || ed.endYear || ed.isCurrentlyStudying) && (
                          <div className="font-mono text-[11px] text-slate-500">
                            {ed.startYear || '—'} —{' '}
                            {ed.isCurrentlyStudying ? 'Cursando actualmente' : ed.endYear || '—'}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Technical Skills */}
              <div className="space-y-2 text-xs">
                <div className="font-display font-bold text-sm text-[#0C336B] flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#EAB021]" />
                  Conocimientos Técnicos ({filledSkills.length})
                </div>
                {filledSkills.length === 0 ? (
                  <p className="text-slate-500">Sin conocimientos técnicos registrados en el CV.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {filledSkills.map((sk) => (
                      <span
                        key={sk.id}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700"
                      >
                        <strong className="text-[#0C336B]">{sk.name}</strong> · {sk.level}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Work References */}
              {filledRefs.length > 0 && (
                <div className="space-y-2 text-xs">
                  <div className="font-display font-bold text-sm text-[#0C336B]">
                    Referencias Laborales ({filledRefs.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filledRefs.map((ref) => (
                      <div
                        key={ref.id}
                        className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200"
                      >
                        <div className="font-bold text-[#0C336B]">{ref.supervisorName || 'Jefe inmediato'}</div>
                        <div className="text-slate-600">{ref.company}</div>
                        {ref.phone && (
                          <div className="font-mono text-[#0F7E8E] mt-0.5">{ref.phone}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadEmploymentApplicationPdf(
                      application.employmentApplicationForm ||
                        buildDefaultEmploymentForm(cv, account),
                      {
                        jobTitle: application.jobTitle,
                        companyName: application.companyName,
                      }
                    )
                  }
                  className="px-4 py-2 rounded-lg border border-[#0F7E8E] bg-white text-[#0F7E8E] text-xs font-semibold hover:bg-teal-50 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar Solicitud de Empleo (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => setInspectedApplicant(null)}
                  className="px-4 py-2 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E]"
                >
                  Cerrar Perfil
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
