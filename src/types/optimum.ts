export type SectionId =
  | 'accesos'
  | 'vacantes'
  | 'notificaciones'
  | 'buscar-candidatos'
  | 'ux-dashboards'
  | 'modulos'
  | 'perfil-cv'
  | 'perfil-empresa'
  | 'propuesta'
  | 'arquitectura'
  | 'ia'
  | 'base-datos'
  | 'roadmap-kpis'
  | 'financiero'
  | 'entregables';

export type AtsStage =
  | 'Aplicado'
  | 'Filtro IA'
  | 'Evaluación'
  | 'Entrevista'
  | 'Oferta'
  | 'Contratado';

export type CaptureChannel =
  | 'WhatsApp Bot'
  | 'Código QR Sucursal'
  | 'LinkedIn'
  | 'Portal Empleo';

export interface CandidateProfile {
  id: string;
  name: string;
  role: string;
  city: string;
  country: string;
  experienceYears: number;
  expectedSalaryUsd: number;
  education: string;
  languages: string[];
  skills: string[];
  certifications: string[];
  discProfile: { D: number; I: number; S: number; C: number; label: string };
  bigFive: { O: number; C: number; E: number; A: number; N: number };
  technicalScores: { excel: number; powerBi: number; leadership: number; emotionalIntel: number };
  gamifiedCognitive: {
    globalFit: number;
    cognitiveAgility: number;
    attentionToDetail: number;
    decisionSpeed: number;
    stressResilience: number;
    biasFreePercentile: number;
  };
  captureChannel: CaptureChannel;
  culturalFit: number;
  atsStage: AtsStage;
  avatarUrl: string;
  availability: string;
  videoIntroDuration: string;
  verifiedDocs: string[];
  turnoverRisk: 'Bajo' | 'Medio';
}

export interface VacancyTarget {
  id: string;
  title: string;
  company: string;
  city: string;
  country: string;
  department: string;
  salaryRangeUsd: [number, number];
  minExperience: number;
  requiredSkills: string[];
  requiredCertifications: string[];
  idealDisc: string;
  roleGenomeBenchmark: {
    cognitiveAgility: number;
    attentionToDetail: number;
    decisionSpeed: number;
    stressResilience: number;
    culturalFit: number;
  };
  openings: number;
  applicantsCount: number;
  daysOpen: number;
}

export interface AcademyCourse {
  id: string;
  title: string;
  category: string;
  format: 'Curso' | 'Microlearning' | 'Certificación' | 'Ruta de Aprendizaje';
  durationHours: number;
  xpPoints: number;
  completionRate: number;
  enrolled: boolean;
  skillsCovered: string[];
  level: 'Básico' | 'Intermedio' | 'Avanzado';
}

export interface AssessmentDefinition {
  id: string;
  name: string;
  category: 'Gamificada / Neurociencia' | 'Psicométrica' | 'Competencias Blandas' | 'Técnica' | 'Comercial';
  durationMin: number;
  dimensions: string[];
  reliabilityAlpha: number;
  description: string;
  sampleBenchmark: { label: string; score: number }[];
}

export interface ArchitectureLayer {
  id: string;
  name: string;
  technology: string;
  role: string;
  azureService: string;
  specs: string[];
  connections: string[];
}

export interface DatabaseTable {
  name: string;
  schema: string;
  description: string;
  securityPolicy: string;
  columns: {
    name: string;
    type: string;
    key?: 'PK' | 'FK' | 'UQ';
    nullable: boolean;
    notes: string;
  }[];
  indexes: string[];
  relations: string[];
}

export interface RoadmapPhase {
  id: string;
  phase: string;
  title: string;
  timeframe: string;
  objective: string;
  deliverables: string[];
  successGate: string;
}

export interface KpiMetric {
  id: string;
  name: string;
  formula: string;
  currentBaselineCA: string;
  optimumTarget: string;
  improvementDelta: string;
  owner: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  audience: string;
  monthlyUsd: number;
  annualDiscountPct: number;
  activeVacanciesLimit: string;
  usersLimit: string;
  assessmentsIncluded: string;
  aiQuota: string;
  academySeats: string;
  sla: string;
  highlights: string[];
}

export interface UserStory {
  id: string;
  epic: string;
  role: string;
  story: string;
  acceptanceCriteria: string;
  priority: 'Alta' | 'Media';
}

export interface UseCase {
  id: string;
  title: string;
  actor: string;
  precondition: string;
  mainFlow: string[];
  postcondition: string;
}

export type ProfileRole = 'master' | 'company' | 'candidate';

export type AppViewMode = 'landing' | 'login-general' | 'login-master' | 'portal';

export interface DemoNotificationEmailRecord {
  id: string;
  toEmail: string;
  ccEmail?: string;
  subject: string;
  body: string;
  sentAt: string;
  type: 'solicitud-demo' | 'activacion-demo-5d';
}

export interface ProvisionedAccount {
  id: string;
  role: ProfileRole;
  fullName: string;
  organization: string;
  email: string;
  accessCode: string;
  city: string;
  country: string;
  planTier?: 'Básico' | 'Profesional' | 'Enterprise';
  status: 'Activo' | 'Suspendido';
  createdBy: string;
  createdAt: string;
  logoUrl?: string;
  isDemo?: boolean;
  demoDurationDays?: number;
  demoStartedAt?: string;
  demoExpiresAt?: string;
  demoEmailRecord?: DemoNotificationEmailRecord;
}

export interface DemoRequestLead {
  id: string;
  contactName: string;
  companyName: string;
  email: string;
  whatsapp: string;
  country: string;
  planInterest: 'Plan Básico' | 'Plan Profesional' | 'Plan Enterprise';
  status: 'Pendiente' | 'Demo 5 Días Activa' | 'Perfil Creado';
  submittedAt: string;
  source?: 'Landing Demo' | 'Portal Empresas';
  linkedAccountId?: string;
  demoExpiresAt?: string;
  notificationEmail?: DemoNotificationEmailRecord;
}

export interface WorkExperienceItem {
  id: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  responsibilities: string;
  mainFunctions?: string[];
  exitReason: string;
  lastSalary: string;
}

export type EducationLevel =
  | 'Estudios Universitarios'
  | 'Bachiller'
  | 'Secundaria'
  | 'Primaria';

export interface EducationRecord {
  id: string;
  level: EducationLevel;
  institution: string;
  startYear: string;
  endYear: string;
  isCurrentlyStudying: boolean;
  degreeTitle: string;
}

export interface TechnicalSkillItem {
  id: string;
  name: string;
  level: 'Básico' | 'Intermedio' | 'Avanzado' | 'Experto';
}

export interface WorkReferenceItem {
  id: string;
  supervisorName: string;
  company: string;
  phone: string;
}

export interface CandidateCvData {
  general: {
    fullName: string;
    nationalId: string;
    birthDate: string;
    city: string;
    email: string;
    phone: string;
    availability?: string;
    photoUrl?: string;
  };
  experiences: WorkExperienceItem[];
  education: EducationRecord[];
  technicalSkills: TechnicalSkillItem[];
  references: WorkReferenceItem[];
  updatedAt: string;
}

export type JobPostingStatus =
  | 'Publicada'
  | 'Pendiente de Aprobación'
  | 'Rechazada'
  | 'Cerrada';

export type JobWorkModality = 'Presencial' | 'Híbrido' | 'Remoto';

export interface JobPosting {
  id: string;
  title: string;
  companyName: string;
  department: string;
  city: string;
  country: string;
  modality: JobWorkModality;
  salaryRange: string;
  description: string;
  requirements: {
    minEducationLevel: EducationLevel;
    minExperienceYears: number;
    requiredSkills: string[];
    mainFunctions?: string[];
    minMatchPercentage?: number;
    additionalNotes?: string;
  };
  status: JobPostingStatus;
  createdByRole: ProfileRole;
  createdByAccountId: string;
  createdByEmail: string;
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
}

export type ApplicationStage =
  | 'Postulado'
  | 'Filtro IA / Revisión'
  | 'Evaluación Psicométrica'
  | 'Entrevista'
  | 'Oferta'
  | 'Contratado'
  | 'Descartado';

export interface RejectionEmailRecord {
  toEmail: string;
  toName: string;
  subject: string;
  body: string;
  sentAt: string;
  sentBy: string;
}

export interface FollowUpEmailRecord {
  id: string;
  toEmail: string;
  toName: string;
  recipientRole: 'company' | 'master';
  subject: string;
  body: string;
  sentAt: string;
  stageAtSend: ApplicationStage;
}

export interface AdvanceNotificationDispatchLog {
  id: string;
  stage: ApplicationStage;
  sentAt: string;
  emailTo: string;
  whatsappTo: string;
  message: string;
}

export interface EmploymentHistoryEntryForm {
  companyName: string;
  positionHeld: string;
  startDate: string;
  endDate: string;
  lastSalary: string;
  exitReason: string;
  additionalBenefits: string;
}

export interface EmploymentApplicationFormData {
  documentCode: 'RHR-01';
  version: '01';
  applicationDate: string;
  fullName: string;
  birthDate: string;
  countryOfResidence: string;
  nationalId: string;
  homeAddress: string;
  mobilePhone: string;
  landlinePhone: string;
  academicLevel: string;
  currentlyWorking: 'Sí' | 'No';
  currentOrLastEmployment: EmploymentHistoryEntryForm;
  previousEmployment1: EmploymentHistoryEntryForm;
  previousEmployment2: EmploymentHistoryEntryForm;
  greatestAchievementAndImpact: string;
  mainStrengths: string;
  improvementOpportunities: string;
  willingToTakeTechnicalTest: 'Sí' | 'No';
  salaryExpectation: string;
  availability: string;
  completedAt: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  candidateAccountId: string;
  candidateName: string;
  candidateEmail: string;
  candidateCity: string;
  appliedAt: string;
  status: ApplicationStage;
  matchPercentage?: number;
  autoDecision?: 'Aprobado para Avanzar' | 'Descartado Automáticamente';
  autoDecisionNote?: string;
  evaluatedAt?: string;
  rejectionEmail?: RejectionEmailRecord;
  followUpMessages?: FollowUpEmailRecord[];
  advanceNotifications?: AdvanceNotificationDispatchLog[];
  employmentApplicationForm?: EmploymentApplicationFormData;
}

export type CandidateNotificationType =
  | 'avance-proceso'
  | 'nueva-vacante'
  | 'descarte-proceso'
  | 'alta-candidato'
  | 'actualizacion-perfil'
  | 'recuperacion-contrasena';

export interface NotificationChannelDispatch {
  platform: boolean;
  email: {
    sent: boolean;
    toEmail: string;
    subject: string;
    body: string;
    sentAt: string;
  };
  whatsapp: {
    sent: boolean;
    toPhone: string;
    message: string;
    sentAt: string;
  };
}

export interface CandidateNotification {
  id: string;
  candidateAccountId: string;
  type: CandidateNotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  jobId?: string;
  jobTitle?: string;
  companyName?: string;
  applicationId?: string;
  previousStage?: ApplicationStage;
  newStage?: ApplicationStage;
  channels: NotificationChannelDispatch;
}



