import { CandidateCvData, JobPosting, WorkExperienceItem } from '../types/optimum';

export interface ExperienceDurationResult {
  hasValidDates: boolean;
  isInvalidRange: boolean;
  totalMonths: number;
  years: number;
  months: number;
  decimalYears: number;
  label: string;
  shortLabel: string;
}

export interface AnalyzedExperienceEntry {
  experience: WorkExperienceItem;
  duration: ExperienceDurationResult;
  isRelatedToTitle: boolean;
  matchedTerms: string[];
}

export interface JobExperienceAnalysis {
  jobTitle: string;
  titleKeywords: string[];
  minRequiredYears: number;
  relatedTotalMonths: number;
  relatedYears: number;
  relatedMonthsPart: number;
  relatedDecimalYears: number;
  relatedLabel: string;
  totalMonths: number;
  totalYears: number;
  totalMonthsPart: number;
  totalDecimalYears: number;
  totalLabel: string;
  experienceMet: boolean;
  analyzedExperiences: AnalyzedExperienceEntry[];
}

export function normalizeExperienceText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s/+&-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseIsoDateParts(raw?: string): { year: number; month: number; day: number } | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (
      year >= 1950 &&
      year <= 2100 &&
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= 31
    ) {
      return { year, month, day };
    }
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return {
    year: parsed.getFullYear(),
    month: parsed.getMonth() + 1,
    day: parsed.getDate(),
  };
}

export function formatYearsAndMonthsLabel(totalMonths: number): string {
  const safeMonths = Math.max(0, Math.floor(totalMonths));
  const years = Math.floor(safeMonths / 12);
  const months = safeMonths % 12;
  const yearLabel = `${years} ${years === 1 ? 'año' : 'años'}`;
  const monthLabel = `${months} ${months === 1 ? 'mes' : 'meses'}`;
  return `${yearLabel} y ${monthLabel}`;
}

export function formatShortYearsAndMonthsLabel(totalMonths: number): string {
  const safeMonths = Math.max(0, Math.floor(totalMonths));
  const years = Math.floor(safeMonths / 12);
  const months = safeMonths % 12;
  if (years > 0 && months > 0) {
    return `${years}a ${months}m`;
  }
  if (years > 0) {
    return `${years} ${years === 1 ? 'año' : 'años'}`;
  }
  return `${months} ${months === 1 ? 'mes' : 'meses'}`;
}

export function calculateExperienceDuration(
  startDate?: string,
  endDate?: string,
  isCurrent?: boolean,
  referenceDate: Date = new Date()
): ExperienceDurationResult {
  const start = parseIsoDateParts(startDate);
  if (!start) {
    return {
      hasValidDates: false,
      isInvalidRange: false,
      totalMonths: 0,
      years: 0,
      months: 0,
      decimalYears: 0,
      label: 'Sin fecha de inicio',
      shortLabel: '—',
    };
  }

  const end =
    isCurrent || !endDate?.trim()
      ? {
          year: referenceDate.getFullYear(),
          month: referenceDate.getMonth() + 1,
          day: referenceDate.getDate(),
        }
      : parseIsoDateParts(endDate);

  if (!end) {
    return {
      hasValidDates: false,
      isInvalidRange: false,
      totalMonths: 0,
      years: 0,
      months: 0,
      decimalYears: 0,
      label: 'Indica fecha de fin o marca empleo actual',
      shortLabel: '—',
    };
  }

  const startTuple = start.year * 10000 + start.month * 100 + start.day;
  const endTuple = end.year * 10000 + end.month * 100 + end.day;
  if (endTuple < startTuple) {
    return {
      hasValidDates: false,
      isInvalidRange: true,
      totalMonths: 0,
      years: 0,
      months: 0,
      decimalYears: 0,
      label: 'La fecha de fin es anterior al inicio',
      shortLabel: 'Fecha inválida',
    };
  }

  let totalMonths = (end.year - start.year) * 12 + (end.month - start.month);
  if (end.day < start.day) {
    totalMonths -= 1;
  }
  totalMonths = Math.max(0, totalMonths);

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const decimalYears = Math.round((totalMonths / 12) * 10) / 10;

  return {
    hasValidDates: true,
    isInvalidRange: false,
    totalMonths,
    years,
    months,
    decimalYears,
    label: formatYearsAndMonthsLabel(totalMonths),
    shortLabel: formatShortYearsAndMonthsLabel(totalMonths),
  };
}

export function summarizeCvExperienceDurations(experiences: WorkExperienceItem[]) {
  let currentMonths = 0;
  let previousMonths = 0;
  let validEntries = 0;

  experiences.forEach((exp) => {
    const hasContent = Boolean(exp.company.trim() || exp.position.trim() || exp.startDate.trim());
    if (!hasContent) return;
    const dur = calculateExperienceDuration(exp.startDate, exp.endDate, exp.isCurrent);
    if (!dur.hasValidDates) return;
    validEntries += 1;
    if (exp.isCurrent) {
      currentMonths += dur.totalMonths;
    } else {
      previousMonths += dur.totalMonths;
    }
  });

  const totalMonths = currentMonths + previousMonths;
  return {
    validEntries,
    currentMonths,
    currentLabel: formatYearsAndMonthsLabel(currentMonths),
    previousMonths,
    previousLabel: formatYearsAndMonthsLabel(previousMonths),
    totalMonths,
    totalDecimalYears: Math.round((totalMonths / 12) * 10) / 10,
    totalLabel: formatYearsAndMonthsLabel(totalMonths),
  };
}

const TITLE_STOPWORDS = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'y',
  'e',
  'o',
  'u',
  'en',
  'para',
  'por',
  'con',
  'sin',
  'a',
  'al',
  'un',
  'una',
  'ii',
  'iii',
  'iv',
  'i',
]);

const GENERIC_HIERARCHY_WORDS = new Set([
  'sr',
  'jr',
  'senior',
  'junior',
  'semi',
  'semisenior',
  'jefe',
  'jefa',
  'lider',
  'coordinador',
  'coordinadora',
  'especialista',
  'analista',
  'auxiliar',
  'asistente',
  'gerente',
  'director',
  'directora',
  'subgerente',
  'supervisor',
  'supervisora',
  'encargado',
  'encargada',
  'ejecutivo',
  'ejecutiva',
  'tecnico',
  'tecnica',
  'profesional',
  'general',
  'regional',
  'corporativo',
  'corporativa',
  'nacional',
  'principal',
  'area',
]);

const DOMAIN_SYNONYM_GROUPS: string[][] = [
  ['contable', 'contabilidad', 'contador', 'contadora', 'contaduria', 'auditoria', 'fiscal', 'tributario'],
  ['financiero', 'financiera', 'finanzas', 'presupuesto', 'presupuestario', 'tesoreria', 'control financiero', 'costos'],
  ['datos', 'analitica', 'inteligencia de negocios', 'business intelligence', 'power bi', 'bi', 'sql', 'estadistica'],
  ['operaciones', 'operativo', 'operativa', 'produccion', 'planta', 'procesos', 'distribucion', 'flota'],
  ['logistica', 'logistico', 'aduanas', 'aduanero', 'comercio exterior', 'importaciones', 'exportaciones', 'suministro', 'almacen', 'bodega', 'inventario'],
  ['recursos humanos', 'talento humano', 'rrhh', 'reclutamiento', 'seleccion', 'nomina', 'planilla', 'compensaciones', 'capacitacion'],
  ['sistemas', 'software', 'desarrollador', 'desarrollo', 'programador', 'programacion', 'tecnologia', 'informatica', 'ti', 'it', 'devops', 'cloud', 'fullstack', 'backend', 'frontend'],
  ['ciberseguridad', 'seguridad informatica', 'iso 27001', 'redes', 'infraestructura'],
  ['sap', 's/4hana', 'erp'],
  ['ventas', 'comercial', 'negocios', 'cuentas', 'ejecutivo de cuentas', 'b2b', 'retail'],
  ['mercadeo', 'marketing', 'publicidad', 'digital', 'redes sociales', 'comunicacion', 'marca'],
  ['administracion', 'administrativo', 'administrativa', 'oficina', 'recepcion', 'asistencia administrativa'],
  ['servicio al cliente', 'atencion al cliente', 'call center', 'soporte', 'mesa de ayuda'],
  ['legal', 'juridico', 'juridica', 'abogado', 'abogada', 'cumplimiento', 'compliance'],
  ['calidad', 'iso 9001', 'aseguramiento de calidad', 'qa', 'control de calidad'],
  ['mantenimiento', 'electrico', 'mecanico', 'electromecanico', 'industrial'],
  ['proyecto', 'proyectos', 'pmo', 'scrum', 'agil'],
];

export function extractJobTitleKeywords(jobTitle: string): string[] {
  const norm = normalizeExperienceText(jobTitle);
  if (!norm) return [];
  const rawTokens = norm
    .split(/[\s/+&,-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !TITLE_STOPWORDS.has(t));

  const domainTokens = rawTokens.filter((t) => !GENERIC_HIERARCHY_WORDS.has(t));
  const selected = domainTokens.length > 0 ? domainTokens : rawTokens;
  return Array.from(new Set(selected));
}

function getTermVariants(keyword: string): string[] {
  const variants = new Set<string>([keyword]);
  if (keyword.length >= 5) {
    variants.add(keyword.slice(0, Math.min(keyword.length, 6)));
  }
  DOMAIN_SYNONYM_GROUPS.forEach((group) => {
    const belongs = group.some(
      (entry) =>
        entry === keyword ||
        (keyword.length >= 4 && entry.includes(keyword)) ||
        (entry.length >= 4 && keyword.includes(entry))
    );
    if (belongs) {
      group.forEach((entry) => variants.add(entry));
    }
  });
  return Array.from(variants);
}

function textMatchesVariant(haystack: string, variant: string): boolean {
  if (!haystack || !variant) return false;
  if (variant.length <= 3) {
    const regex = new RegExp(`(^|\\s|/|&|-)${variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|\\s|/|&|-)`, 'i');
    return regex.test(haystack);
  }
  return haystack.includes(variant);
}

export function evaluateExperienceRelevanceToJob(
  exp: WorkExperienceItem,
  jobTitle: string
): { isRelated: boolean; matchedTerms: string[] } {
  const titleKeywords = extractJobTitleKeywords(jobTitle);
  if (titleKeywords.length === 0) {
    return { isRelated: true, matchedTerms: [] };
  }

  const posText = normalizeExperienceText(exp.position || '');
  const respText = normalizeExperienceText(exp.responsibilities || '');
  const hasAnyContent = Boolean(posText || respText || exp.company.trim());
  if (!hasAnyContent) {
    return { isRelated: false, matchedTerms: [] };
  }

  const positionMatches: string[] = [];
  const respMatches: string[] = [];

  titleKeywords.forEach((kw) => {
    const variants = getTermVariants(kw);
    if (variants.some((v) => textMatchesVariant(posText, v))) {
      positionMatches.push(kw);
    } else if (variants.some((v) => textMatchesVariant(respText, v))) {
      respMatches.push(kw);
    }
  });

  const matchedTerms = Array.from(new Set([...positionMatches, ...respMatches]));
  const isRelated =
    positionMatches.length >= 1 ||
    (titleKeywords.length === 1 ? respMatches.length >= 1 : respMatches.length >= 2);

  return { isRelated, matchedTerms };
}

export function analyzeCandidateExperienceForJob(
  cv: CandidateCvData,
  job: Pick<JobPosting, 'title' | 'requirements'>
): JobExperienceAnalysis {
  const titleKeywords = extractJobTitleKeywords(job.title);
  const minRequiredYears = Math.max(0, Number(job.requirements?.minExperienceYears || 0));

  let relatedTotalMonths = 0;
  let totalMonths = 0;
  const analyzedExperiences: AnalyzedExperienceEntry[] = [];

  cv.experiences.forEach((exp) => {
    const hasContent = Boolean(exp.company.trim() || exp.position.trim());
    if (!hasContent) return;

    const duration = calculateExperienceDuration(exp.startDate, exp.endDate, exp.isCurrent);
    const monthsToCount = duration.hasValidDates ? duration.totalMonths : 0;
    const relevance = evaluateExperienceRelevanceToJob(exp, job.title);

    totalMonths += monthsToCount;
    if (relevance.isRelated) {
      relatedTotalMonths += monthsToCount;
    }

    analyzedExperiences.push({
      experience: exp,
      duration,
      isRelatedToTitle: relevance.isRelated,
      matchedTerms: relevance.matchedTerms,
    });
  });

  const relatedDecimalYears = Math.round((relatedTotalMonths / 12) * 10) / 10;
  const totalDecimalYears = Math.round((totalMonths / 12) * 10) / 10;

  return {
    jobTitle: job.title,
    titleKeywords,
    minRequiredYears,
    relatedTotalMonths,
    relatedYears: Math.floor(relatedTotalMonths / 12),
    relatedMonthsPart: relatedTotalMonths % 12,
    relatedDecimalYears,
    relatedLabel: formatYearsAndMonthsLabel(relatedTotalMonths),
    totalMonths,
    totalYears: Math.floor(totalMonths / 12),
    totalMonthsPart: totalMonths % 12,
    totalDecimalYears,
    totalLabel: formatYearsAndMonthsLabel(totalMonths),
    experienceMet: relatedDecimalYears >= minRequiredYears,
    analyzedExperiences,
  };
}

export function getExperienceFunctionsList(
  exp: Pick<WorkExperienceItem, 'responsibilities' | 'mainFunctions'>
): string[] {
  if (Array.isArray(exp.mainFunctions)) {
    return exp.mainFunctions.map((fn) => fn.trim()).filter(Boolean);
  }
  const raw = (exp.responsibilities || '').trim();
  if (!raw) return [];
  return raw
    .split(/\n+|[;•]+/)
    .map((part) => part.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);
}
