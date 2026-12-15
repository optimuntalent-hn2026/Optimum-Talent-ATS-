import React, { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Download,
  Filter,
  GraduationCap,
  Languages,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  UserSearch,
  Users,
  X,
} from 'lucide-react';
import { createDefaultCandidateCv } from '../../data/accessSeed';
import { CANDIDATES_DATA } from '../../data/optimumData';
import {
  CandidateCvData,
  EducationLevel,
  JobApplication,
  JobPosting,
  ProvisionedAccount,
  TechnicalSkillItem,
} from '../../types/optimum';
import {
  buildDefaultEmploymentForm,
  downloadEmploymentApplicationPdf,
} from '../../utils/employmentApplicationPdf';
import {
  computeCandidateExperienceYears,
  evaluateCandidateEligibility,
  getCandidateHighestEducation,
} from './VacanciesPortalSection';
import {
  calculateExperienceDuration,
  getExperienceFunctionsList,
} from '../../utils/experienceDuration';

interface CandidateSearchSectionProps {
  currentAccount: ProvisionedAccount;
  accounts: ProvisionedAccount[];
  cvProfiles: Record<string, CandidateCvData>;
  jobPostings: JobPosting[];
  jobApplications?: JobApplication[];
  onGoToVacancies?: () => void;
}

interface SearchableCandidate {
  id: string;
  name: string;
  headline: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  photoUrl?: string;
  sourceLabel: 'Candidato Registrado' | 'Talent Pool Verificado';
  cv: CandidateCvData;
  experienceYears: number;
  highestEducationLabel: string;
  highestEducationRank: number;
  isCurrentlyEmployed: boolean;
  companiesWorked: string[];
  languages: string[];
  certifications: string[];
  globalFit?: number;
  availability: string;
  updatedAt: string;
}

const EDUCATION_RANK: Record<EducationLevel, number> = {
  Primaria: 1,
  Secundaria: 2,
  Bachiller: 3,
  'Estudios Universitarios': 4,
};

const SKILL_LEVEL_RANK: Record<TechnicalSkillItem['level'], number> = {
  Básico: 1,
  Intermedio: 2,
  Avanzado: 3,
  Experto: 4,
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const POOL_SUPPLEMENT_EXPERIENCES: Record<
  string,
  {
    experiences: CandidateCvData['experiences'];
    educationLevel: EducationLevel;
    references: CandidateCvData['references'];
  }
> = {
  'CAN-1124': {
    educationLevel: 'Estudios Universitarios',
    experiences: [
      {
        id: 'EXP-AP-1',
        company: 'BAC Credomatic Regional',
        position: 'Gerente Comercial Regional B2B',
        startDate: '2021-01-10',
        endDate: '',
        isCurrent: true,
        responsibilities:
          'Dirección de cuentas corporativas B2B, negociación de portafolio regional en Guatemala y Honduras, liderazgo de equipo comercial de 18 ejecutivos.',
        exitReason: '',
        lastSalary: 'USD 4,200',
      },
      {
        id: 'EXP-AP-2',
        company: 'Cervecería Centro Americana S.A.',
        position: 'Jefe de Ventas Corporativas',
        startDate: '2016-06-01',
        endDate: '2020-12-15',
        isCurrent: false,
        responsibilities:
          'Expansión de canales de distribución mayorista, implementación de CRM Dynamics y cumplimiento de metas trimestrales.',
        exitReason: 'Ascenso a gerencia regional',
        lastSalary: 'USD 3,100',
      },
    ],
    references: [
      {
        id: 'REF-AP-1',
        supervisorName: 'Lic. Rodrigo Asturias',
        company: 'BAC Credomatic Regional',
        phone: '+502 2361-8800',
      },
    ],
  },
  'CAN-1156': {
    educationLevel: 'Estudios Universitarios',
    experiences: [
      {
        id: 'EXP-VM-1',
        company: 'Amazon Costa Rica (CX Operations)',
        position: 'Coordinadora de Experiencia al Cliente',
        startDate: '2022-04-01',
        endDate: '',
        isCurrent: true,
        responsibilities:
          'Gestión de calidad omnicanal en Zendesk bajo estándares COPC, entrenamiento de agentes bilingües y mejora de NPS.',
        exitReason: '',
        lastSalary: 'USD 2,100',
      },
      {
        id: 'EXP-VM-2',
        company: 'Grupo Britt Costa Rica',
        position: 'Supervisora de Servicio al Cliente',
        startDate: '2020-01-15',
        endDate: '2022-03-20',
        isCurrent: false,
        responsibilities:
          'Atención a clientes corporativos, seguimiento de indicadores SLA y reportes semanales en Excel.',
        exitReason: 'Búsqueda de retos internacionales',
        lastSalary: 'USD 1,650',
      },
    ],
    references: [
      {
        id: 'REF-VM-1',
        supervisorName: 'Mariana Solís',
        company: 'Grupo Britt Costa Rica',
        phone: '+506 2277-4500',
      },
    ],
  },
  'CAN-1190': {
    educationLevel: 'Estudios Universitarios',
    experiences: [
      {
        id: 'EXP-FA-1',
        company: 'Tigo El Salvador (Millicom)',
        position: 'Desarrollador Full-Stack .NET / React',
        startDate: '2021-08-01',
        endDate: '',
        isCurrent: true,
        responsibilities:
          'Arquitectura de microservicios en .NET 9, interfaces React con TypeScript, optimización de consultas SQL Server y despliegues en Microsoft Azure.',
        exitReason: '',
        lastSalary: 'USD 3,100',
      },
      {
        id: 'EXP-FA-2',
        company: 'Banco Agrícola El Salvador',
        position: 'Ingeniero de Software Backend',
        startDate: '2019-03-01',
        endDate: '2021-07-15',
        isCurrent: false,
        responsibilities:
          'Integración de APIs bancarias REST, automatización de reportería en SQL Server y Power BI.',
        exitReason: 'Proyecto de transformación cloud',
        lastSalary: 'USD 2,400',
      },
    ],
    references: [
      {
        id: 'REF-FA-1',
        supervisorName: 'Ing. Mauricio Portillo',
        company: 'Banco Agrícola El Salvador',
        phone: '+503 2267-5100',
      },
    ],
  },
  'CAN-1215': {
    educationLevel: 'Estudios Universitarios',
    experiences: [
      {
        id: 'EXP-LP-1',
        company: 'Grupo Karim’s Honduras',
        position: 'Jefa de Talento y Cultura Corporativa',
        startDate: '2021-05-01',
        endDate: '',
        isCurrent: true,
        responsibilities:
          'Liderazgo de atracción de talento, implementación de People Analytics en Power BI, evaluaciones psicométricas DISC y programas de retención.',
        exitReason: '',
        lastSalary: 'L 68,000 / USD 2,750',
      },
      {
        id: 'EXP-LP-2',
        company: 'Diunsa Corporativo',
        position: 'Coordinadora de Desarrollo Organizacional',
        startDate: '2017-09-01',
        endDate: '2021-04-15',
        isCurrent: false,
        responsibilities:
          'Diseño de planes de sucesión, capacitación corporativa y seguimiento de clima laboral.',
        exitReason: 'Crecimiento a jefatura regional',
        lastSalary: 'L 48,000 / USD 1,950',
      },
    ],
    references: [
      {
        id: 'REF-LP-1',
        supervisorName: 'Lic. Claudia Handal',
        company: 'Diunsa Corporativo',
        phone: '+504 2239-4400',
      },
    ],
  },
};

export const CandidateSearchSection: React.FC<CandidateSearchSectionProps> = ({
  currentAccount,
  accounts,
  cvProfiles,
  jobPostings,
  jobApplications = [],
  onGoToVacancies,
}) => {
  // Search & Filter states
  const [nameQuery, setNameQuery] = useState('');
  const [experienceQuery, setExperienceQuery] = useState('');
  const [companyWorkedQuery, setCompanyWorkedQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('Todas');
  const [countryFilter, setCountryFilter] = useState('Todos');
  const [minYearsFilter, setMinYearsFilter] = useState<number>(0);
  const [seniorityFilter, setSeniorityFilter] = useState<'Todos' | 'junior' | 'semi' | 'senior'>('Todos');
  const [skillsQuery, setSkillsQuery] = useState('');
  const [minSkillLevel, setMinSkillLevel] = useState<'Todos' | TechnicalSkillItem['level']>('Todos');
  const [minEducationFilter, setMinEducationFilter] = useState<'Todos' | EducationLevel>('Todos');
  const [employmentFilter, setEmploymentFilter] = useState<'Todos' | 'disponible' | 'empleado'>('Todos');
  const [languageFilter, setLanguageFilter] = useState('Todos');
  const [compareJobId, setCompareJobId] = useState<string>('');
  const [onlyEligibleForJob, setOnlyEligibleForJob] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'relevance' | 'experience-desc' | 'recent' | 'name-asc'>('relevance');

  // Inspecting CV modal + Contact notice
  const [inspectedCandidate, setInspectedCandidate] = useState<SearchableCandidate | null>(null);
  const [invitedCandidateIds, setInvitedCandidateIds] = useState<Record<string, string>>({});
  const [inviteMessageToast, setInviteMessageToast] = useState<string | null>(null);

  // Build unified candidate directory combining real platform accounts+CVs AND verified Talent Pool
  const allCandidates = useMemo<SearchableCandidate[]>(() => {
    const list: SearchableCandidate[] = [];
    const seenEmailsOrNames = new Set<string>();

    // 1. Registered candidate accounts + live edited CVs
    accounts
      .filter((a) => a.role === 'candidate' && a.status === 'Activo')
      .forEach((acc) => {
        const cv = cvProfiles[acc.id] || createDefaultCandidateCv(acc);
        const fullName = cv.general.fullName.trim() || acc.fullName;
        const email = cv.general.email.trim() || acc.email;
        const city = cv.general.city.trim() || acc.city || 'Tegucigalpa';
        const phone = cv.general.phone.trim() || 'No especificado';

        const poolMatch = CANDIDATES_DATA.find(
          (c) => normalizeText(c.name) === normalizeText(fullName)
        );

        const expYears = computeCandidateExperienceYears(cv);
        const eduInfo = getCandidateHighestEducation(cv);
        const companiesWorked = Array.from(
          new Set(cv.experiences.map((e) => e.company.trim()).filter(Boolean))
        );
        const isCurrentlyEmployed = cv.experiences.some(
          (e) => e.isCurrent && (e.company.trim() || e.position.trim())
        );
        const currentExp = cv.experiences.find((e) => e.isCurrent && e.position.trim());
        const latestExp = cv.experiences.find((e) => e.position.trim());

        seenEmailsOrNames.add(normalizeText(email));
        seenEmailsOrNames.add(normalizeText(fullName));

        list.push({
          id: acc.id,
          name: fullName,
          headline:
            currentExp?.position ||
            latestExp?.position ||
            acc.organization ||
            'Profesional Activo',
          email,
          phone,
          city,
          country: acc.country || 'Honduras',
          photoUrl: cv.general.photoUrl || poolMatch?.avatarUrl,
          sourceLabel: 'Candidato Registrado',
          cv,
          experienceYears: expYears > 0 ? expYears : poolMatch?.experienceYears || 0,
          highestEducationLabel:
            eduInfo.rank > 0 ? eduInfo.label : poolMatch?.education || 'Sin formación registrada',
          highestEducationRank: eduInfo.rank,
          isCurrentlyEmployed,
          companiesWorked,
          languages: poolMatch?.languages || ['Español (Nativo)'],
          certifications: poolMatch?.certifications || [],
          globalFit: poolMatch?.gamifiedCognitive.globalFit,
          availability:
            cv.general.availability?.trim() ||
            (isCurrentlyEmployed ? 'Laborando actualmente (Preaviso)' : 'Disponibilidad inmediata'),
          updatedAt: cv.updatedAt || acc.createdAt,
        });
      });

    // 2. Remaining Talent Pool candidates (not duplicated by registered accounts)
    CANDIDATES_DATA.forEach((pool) => {
      if (seenEmailsOrNames.has(normalizeText(pool.name))) return;
      const supp = POOL_SUPPLEMENT_EXPERIENCES[pool.id];
      const experiences = supp?.experiences || [];
      const syntheticCv: CandidateCvData = {
        general: {
          fullName: pool.name,
          nationalId: 'Verificado Regional',
          birthDate: '',
          city: pool.city,
          email: `${normalizeText(pool.name).replace(/\s+/g, '.')}@talentpool.optimum.hn`,
          phone: 'Contacto vía Plataforma',
          photoUrl: pool.avatarUrl,
        },
        experiences,
        education: [
          {
            id: `EDU-${pool.id}`,
            level: supp?.educationLevel || 'Estudios Universitarios',
            institution: pool.education.split('·')[1]?.trim() || 'Institución Verificada',
            startYear: '',
            endYear: '',
            isCurrentlyStudying: false,
            degreeTitle: pool.education.split('·')[0]?.trim() || pool.education,
          },
        ],
        technicalSkills: pool.skills.map((sk, idx) => ({
          id: `SK-${pool.id}-${idx}`,
          name: sk,
          level: idx < 2 ? 'Experto' : 'Avanzado',
        })),
        references: supp?.references || [],
        updatedAt: '2026-11-22',
      };

      const companiesWorked = Array.from(
        new Set(experiences.map((e) => e.company.trim()).filter(Boolean))
      );
      const isCurrentlyEmployed = experiences.some((e) => e.isCurrent);

      list.push({
        id: pool.id,
        name: pool.name,
        headline: pool.role,
        email: syntheticCv.general.email,
        phone: syntheticCv.general.phone,
        city: pool.city,
        country: pool.country,
        photoUrl: pool.avatarUrl,
        sourceLabel: 'Talent Pool Verificado',
        cv: syntheticCv,
        experienceYears: pool.experienceYears,
        highestEducationLabel: pool.education,
        highestEducationRank: EDUCATION_RANK[supp?.educationLevel || 'Estudios Universitarios'],
        isCurrentlyEmployed,
        companiesWorked,
        languages: pool.languages,
        certifications: pool.certifications,
        globalFit: pool.gamifiedCognitive.globalFit,
        availability: pool.availability,
        updatedAt: '2026-11-22',
      });
    });

    return list;
  }, [accounts, cvProfiles]);

  // Dynamic filter options extracted from all candidates
  const availableCities = useMemo(
    () => Array.from(new Set(allCandidates.map((c) => c.city).filter(Boolean))).sort(),
    [allCandidates]
  );

  const availableCountries = useMemo(
    () => Array.from(new Set(allCandidates.map((c) => c.country).filter(Boolean))).sort(),
    [allCandidates]
  );

  const availableCompaniesWorked = useMemo(
    () =>
      Array.from(
        new Set(allCandidates.flatMap((c) => c.companiesWorked).filter(Boolean))
      ).sort(),
    [allCandidates]
  );

  const popularSkills = useMemo(() => {
    const counts = new Map<string, number>();
    allCandidates.forEach((c) => {
      c.cv.technicalSkills.forEach((s) => {
        const clean = s.name.trim();
        if (!clean) return;
        counts.set(clean, (counts.get(clean) || 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([skill]) => skill);
  }, [allCandidates]);

  const companyJobs = useMemo(() => {
    const base =
      currentAccount.role === 'master'
        ? jobPostings
        : jobPostings.filter(
            (j) =>
              j.createdByAccountId === currentAccount.id ||
              j.companyName.toLowerCase() === currentAccount.organization.toLowerCase()
          );
    return base.filter((j) => j.status === 'Publicada' || j.status === 'Pendiente de Aprobación');
  }, [jobPostings, currentAccount]);

  const comparedJob = useMemo(
    () => companyJobs.find((j) => j.id === compareJobId) || null,
    [companyJobs, compareJobId]
  );

  // Filter & Score candidates
  const filteredResults = useMemo(() => {
    const nameQ = normalizeText(nameQuery);
    const expQ = normalizeText(experienceQuery);
    const compQ = normalizeText(companyWorkedQuery);
    const reqSkills = skillsQuery
      .split(',')
      .map((s) => normalizeText(s))
      .filter(Boolean);

    const results = allCandidates
      .map((cand) => {
        let relevanceScore = 0;

        // 0. Candidate Name filter
        if (nameQ) {
          const candNameNorm = normalizeText(cand.name);
          const nameTokens = nameQ.split(/\s+/).filter(Boolean);
          const allNameTokensMatch = nameTokens.every((t) => candNameNorm.includes(t));
          if (!allNameTokensMatch) return null;
          relevanceScore += 35;
        }

        // 1. Work experience / Position / Responsibilities / Headline / Name filter
        if (expQ) {
          const hay = normalizeText(
            [
              cand.name,
              cand.headline,
              cand.highestEducationLabel,
              ...cand.cv.experiences.map((e) => `${e.position} ${e.responsibilities} ${e.company}`),
              ...cand.cv.education.map((ed) => `${ed.degreeTitle} ${ed.institution}`),
            ].join(' ')
          );
          const tokens = expQ.split(/\s+/).filter(Boolean);
          const allTokensMatch = tokens.every((t) => hay.includes(t));
          if (!allTokensMatch) return null;
          relevanceScore += 30;
        }

        // 2. Companies worked at filter
        if (compQ) {
          const workedMatch = cand.companiesWorked.some((co) =>
            normalizeText(co).includes(compQ)
          );
          if (!workedMatch) return null;
          relevanceScore += 25;
        }

        // 3. City filter
        if (cityFilter !== 'Todas') {
          if (normalizeText(cand.city) !== normalizeText(cityFilter)) return null;
          relevanceScore += 10;
        }

        // 4. Country filter
        if (countryFilter !== 'Todos') {
          if (normalizeText(cand.country) !== normalizeText(countryFilter)) return null;
        }

        // 5. Years of experience & Seniority filter
        if (cand.experienceYears < minYearsFilter) return null;
        if (seniorityFilter === 'junior' && cand.experienceYears > 2) return null;
        if (seniorityFilter === 'semi' && (cand.experienceYears < 2 || cand.experienceYears > 5)) {
          return null;
        }
        if (seniorityFilter === 'senior' && cand.experienceYears < 5) return null;

        // 6. Technical skills + Minimum proficiency level
        const activeSkills = cand.cv.technicalSkills.filter((s) => s.name.trim());
        if (reqSkills.length > 0) {
          const allSkillsMatched = reqSkills.every((rs) =>
            activeSkills.some((sk) => {
              const nameMatch = normalizeText(sk.name).includes(rs) || rs.includes(normalizeText(sk.name));
              if (!nameMatch) return false;
              if (minSkillLevel !== 'Todos') {
                return SKILL_LEVEL_RANK[sk.level] >= SKILL_LEVEL_RANK[minSkillLevel];
              }
              return true;
            })
          );
          if (!allSkillsMatched) return null;
          relevanceScore += reqSkills.length * 15;
        } else if (minSkillLevel !== 'Todos') {
          const hasMinLevel = activeSkills.some(
            (sk) => SKILL_LEVEL_RANK[sk.level] >= SKILL_LEVEL_RANK[minSkillLevel]
          );
          if (!hasMinLevel) return null;
        }

        // 7. Minimum Education Level
        if (minEducationFilter !== 'Todos') {
          if (cand.highestEducationRank < EDUCATION_RANK[minEducationFilter]) return null;
        }

        // 8. Employment status
        if (employmentFilter === 'disponible' && cand.isCurrentlyEmployed) return null;
        if (employmentFilter === 'empleado' && !cand.isCurrentlyEmployed) return null;

        // 9. Language / Certification filter
        if (languageFilter !== 'Todos') {
          const langNorm = normalizeText(languageFilter);
          const hasLang = cand.languages.some((l) => normalizeText(l).includes(langNorm));
          if (!hasLang) return null;
        }

        // 10. Optional Job Posting comparison
        let jobMatchPct: number | null = null;
        let jobEligible: boolean | null = null;
        if (comparedJob) {
          const evalRes = evaluateCandidateEligibility(cand.cv, comparedJob);
          jobEligible = evalRes.meetsThreshold;
          if (onlyEligibleForJob && !evalRes.meetsThreshold) return null;

          jobMatchPct = evalRes.matchPercentage;
          relevanceScore += jobMatchPct;
        } else if (cand.globalFit) {
          relevanceScore += Math.round(cand.globalFit / 3);
        }

        relevanceScore += Math.min(20, Math.round(cand.experienceYears * 2));

        return {
          candidate: cand,
          relevanceScore,
          jobMatchPct,
          jobEligible,
        };
      })
      .filter(
        (
          item
        ): item is {
          candidate: SearchableCandidate;
          relevanceScore: number;
          jobMatchPct: number | null;
          jobEligible: boolean | null;
        } => item !== null
      );

    results.sort((a, b) => {
      if (sortBy === 'experience-desc') {
        return b.candidate.experienceYears - a.candidate.experienceYears;
      }
      if (sortBy === 'recent') {
        return b.candidate.updatedAt.localeCompare(a.candidate.updatedAt);
      }
      if (sortBy === 'name-asc') {
        return a.candidate.name.localeCompare(b.candidate.name);
      }
      // relevance
      return b.relevanceScore - a.relevanceScore;
    });

    return results;
  }, [
    allCandidates,
    nameQuery,
    experienceQuery,
    companyWorkedQuery,
    cityFilter,
    countryFilter,
    minYearsFilter,
    seniorityFilter,
    skillsQuery,
    minSkillLevel,
    minEducationFilter,
    employmentFilter,
    languageFilter,
    comparedJob,
    onlyEligibleForJob,
    sortBy,
  ]);

  const activeFiltersCount = [
    nameQuery.trim() !== '',
    experienceQuery.trim() !== '',
    companyWorkedQuery.trim() !== '',
    cityFilter !== 'Todas',
    countryFilter !== 'Todos',
    minYearsFilter > 0,
    seniorityFilter !== 'Todos',
    skillsQuery.trim() !== '',
    minSkillLevel !== 'Todos',
    minEducationFilter !== 'Todos',
    employmentFilter !== 'Todos',
    languageFilter !== 'Todos',
    compareJobId !== '',
  ].filter(Boolean).length;

  const resetAllFilters = () => {
    setNameQuery('');
    setExperienceQuery('');
    setCompanyWorkedQuery('');
    setCityFilter('Todas');
    setCountryFilter('Todos');
    setMinYearsFilter(0);
    setSeniorityFilter('Todos');
    setSkillsQuery('');
    setMinSkillLevel('Todos');
    setMinEducationFilter('Todos');
    setEmploymentFilter('Todos');
    setLanguageFilter('Todos');
    setCompareJobId('');
    setOnlyEligibleForJob(false);
    setSortBy('relevance');
  };

  const handleToggleSkillChip = (skillName: string) => {
    const existing = skillsQuery
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = existing.some((s) => normalizeText(s) === normalizeText(skillName));
    if (exists) {
      setSkillsQuery(
        existing.filter((s) => normalizeText(s) !== normalizeText(skillName)).join(', ')
      );
    } else {
      setSkillsQuery([...existing, skillName].join(', '));
    }
  };

  const handleInviteCandidate = (cand: SearchableCandidate) => {
    const contextLabel = comparedJob
      ? `a la vacante "${comparedJob.title}"`
      : `a participar en procesos de ${currentAccount.organization}`;
    setInvitedCandidateIds((prev) => ({
      ...prev,
      [cand.id]: `${new Date().toISOString().slice(0, 10)} · ${contextLabel}`,
    }));
    setInviteMessageToast(
      `Invitación registrada para ${cand.name} (${cand.email}) ${contextLabel} en nombre de ${currentAccount.organization}.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {currentAccount.role === 'company' && currentAccount.logoUrl ? (
            <div className="w-12 h-12 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={currentAccount.logoUrl}
                alt={`Logo ${currentAccount.organization}`}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-12 h-12 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-center shrink-0">
              <UserSearch className="w-6 h-6 text-[#0F7E8E]" />
            </div>
          )}
          <div>
            <div className="text-xs font-semibold text-[#0F7E8E]">
              Búsqueda Directa de Talento · {currentAccount.organization}
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B]">
              Buscador Avanzado de Candidatos
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Ubica candidatos registrados y del Talent Pool filtrando por nombre, experiencia laboral, empresas donde han trabajado, ciudad, años de experiencia, conocimientos técnicos y nivel académico.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-4 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-center">
            <div className="text-[11px] text-slate-500">Coincidencias</div>
            <div className="font-mono text-lg font-bold text-[#0C336B] tabular-nums">
              {filteredResults.length} / {allCandidates.length}
            </div>
          </div>
          {onGoToVacancies && (
            <button
              type="button"
              onClick={onGoToVacancies}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0C336B] hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <Briefcase className="w-3.5 h-3.5 text-[#0F7E8E]" />
              Mis Vacantes
            </button>
          )}
        </div>
      </section>

      {inviteMessageToast && (
        <div className="p-4 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D] font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{inviteMessageToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setInviteMessageToast(null)}
            aria-label="Cerrar mensaje"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Comprehensive Multi-Criteria Filter Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#0F7E8E]" />
            <h3 className="font-display font-bold text-base text-[#0C336B]">
              Filtros de Búsqueda Especializada
            </h3>
            {activeFiltersCount > 0 && (
              <span className="px-2 py-0.5 rounded bg-[#0C336B] text-white text-[11px] font-mono font-semibold">
                {activeFiltersCount} activo(s)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={resetAllFilters}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Limpiar Filtros
          </button>
        </div>

        {/* Row 1: Name + Core Requested Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Nombre del Candidato
            </label>
            <div className="relative">
              <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
                placeholder="Ej. Carlos, Valeria, Sofía..."
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Experiencia Laboral / Puesto / Funciones
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={experienceQuery}
                onChange={(e) => setExperienceQuery(e.target.value)}
                placeholder="Ej. Analista, Power BI, Gerente..."
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Empresa donde ha Trabajado
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                list="worked-companies-list"
                value={companyWorkedQuery}
                onChange={(e) => setCompanyWorkedQuery(e.target.value)}
                placeholder="Ej. Cervecería, BAC, Tigo..."
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
              />
              <datalist id="worked-companies-list">
                {availableCompaniesWorked.map((comp) => (
                  <option key={comp} value={comp} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Ciudad de Residencia
            </label>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
            >
              <option value="Todas">Todas las ciudades</option>
              {availableCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Experience, Knowledge, Proficiency, Education */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Años de Experiencia Mínima
            </label>
            <select
              value={minYearsFilter}
              onChange={(e) => setMinYearsFilter(Number(e.target.value))}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
            >
              <option value={0}>Cualquier experiencia (0+ años)</option>
              <option value={1}>1+ año de experiencia</option>
              <option value={2}>2+ años de experiencia</option>
              <option value={3}>3+ años de experiencia</option>
              <option value={5}>5+ años (Senior)</option>
              <option value={7}>7+ años (Especialista / Líder)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Conocimientos Técnicos (separados por coma)
            </label>
            <input
              type="text"
              value={skillsQuery}
              onChange={(e) => setSkillsQuery(e.target.value)}
              placeholder="Ej. Excel, Power BI, SQL, SAP..."
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Dominio de Conocimiento
            </label>
            <select
              value={minSkillLevel}
              onChange={(e) =>
                setMinSkillLevel(e.target.value as 'Todos' | TechnicalSkillItem['level'])
              }
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
            >
              <option value="Todos">Cualquier nivel de dominio</option>
              <option value="Intermedio">Intermedio o superior</option>
              <option value="Avanzado">Avanzado o Experto</option>
              <option value="Experto">Solo nivel Experto</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Formación Académica Mínima
            </label>
            <select
              value={minEducationFilter}
              onChange={(e) =>
                setMinEducationFilter(e.target.value as 'Todos' | EducationLevel)
              }
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
            >
              <option value="Todos">Todos los niveles</option>
              <option value="Primaria">Primaria</option>
              <option value="Secundaria">Secundaria</option>
              <option value="Bachiller">Bachiller / Técnico</option>
              <option value="Estudios Universitarios">Estudios Universitarios / Posgrado</option>
            </select>
          </div>
        </div>

        {/* Row 3: Additional HR Filters (Employment, Seniority, Country, Language, Compare to Vacancy, Sort) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs pt-2 border-t border-slate-100">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Situación Laboral Actual
            </label>
            <select
              value={employmentFilter}
              onChange={(e) =>
                setEmploymentFilter(e.target.value as 'Todos' | 'disponible' | 'empleado')
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Todos">Disponibles y empleados</option>
              <option value="disponible">Disponible (Sin empleo actual)</option>
              <option value="empleado">Laborando actualmente</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Rango / Seniority</label>
            <select
              value={seniorityFilter}
              onChange={(e) =>
                setSeniorityFilter(
                  e.target.value as 'Todos' | 'junior' | 'semi' | 'senior'
                )
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Todos">Todos los rangos</option>
              <option value="junior">Junior (0 – 2 años)</option>
              <option value="semi">Semi-Senior (2 – 5 años)</option>
              <option value="senior">Senior (5+ años)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">País</label>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Todos">Todos los países</option>
              {availableCountries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Idioma</label>
            <select
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Todos">Cualquier idioma</option>
              <option value="Inglés">Inglés (B2 / C1)</option>
              <option value="Español">Español</option>
              <option value="Portugués">Portugués</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Comparar contra Vacante
            </label>
            <select
              value={compareJobId}
              onChange={(e) => {
                setCompareJobId(e.target.value);
                if (!e.target.value) setOnlyEligibleForJob(false);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Sin vacante seleccionada</option>
              {companyJobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ordenar Resultados</label>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as 'relevance' | 'experience-desc' | 'recent' | 'name-asc'
                )
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="relevance">Mayor Relevancia / Ajuste</option>
              <option value="experience-desc">Más Años de Experiencia</option>
              <option value="recent">CV Recién Actualizado</option>
              <option value="name-asc">Nombre (A – Z)</option>
            </select>
          </div>
        </div>

        {/* Quick Skill Shortcuts + Vacancy Eligibility Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 font-semibold mr-1">Conocimientos rápidos:</span>
            {popularSkills.map((skill) => {
              const active = skillsQuery
                .split(',')
                .some((s) => normalizeText(s) === normalizeText(skill));
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => handleToggleSkillChip(skill)}
                  className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-[#0C336B] text-white border-[#0C336B]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-[#0F7E8E]'
                  }`}
                >
                  {skill}
                </button>
              );
            })}
          </div>

          {comparedJob && (
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-[#0C336B] font-semibold cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={onlyEligibleForJob}
                onChange={(e) => setOnlyEligibleForJob(e.target.checked)}
                className="accent-[#0F7E8E] w-4 h-4"
              />
              <span>Solo candidatos 100% elegibles para &quot;{comparedJob.title}&quot;</span>
            </label>
          )}
        </div>
      </section>

      {/* Results List */}
      {filteredResults.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="font-display font-bold text-base text-[#0C336B]">
            No se encontraron candidatos con esos filtros
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Prueba flexibilizando los años mínimos de experiencia, el nivel de dominio técnico o limpiando algún filtro de empresa o ciudad.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-4 py-2 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E]"
          >
            Restablecer Todos los Filtros
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredResults.map(({ candidate: cand, jobMatchPct, jobEligible }) => {
            const initials = cand.name
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase() || '')
              .join('');
            const invitedInfo = invitedCandidateIds[cand.id];

            return (
              <article
                key={cand.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4 hover:border-[#0F7E8E] transition-colors"
              >
                <div className="space-y-4">
                  {/* Top Row: Photo, Name, Role, City, Match */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <div className="w-14 h-14 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                        {cand.photoUrl ? (
                          <img
                            src={cand.photoUrl}
                            alt={cand.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-display font-bold text-base text-[#0C336B]">
                            {initials}
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-[#0C336B]">
                            {cand.name}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              cand.sourceLabel === 'Candidato Registrado'
                                ? 'bg-teal-50 text-[#0F7E8E] border-teal-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {cand.sourceLabel}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-[#0F7E8E] mt-0.5">
                          {cand.headline}
                        </div>
                        <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {cand.city}, {cand.country}
                          </span>
                          <span className="font-mono font-semibold text-[#0C336B]">
                            · {cand.experienceYears} año(s) exp.
                          </span>
                          <span>
                            ·{' '}
                            <span
                              className={`font-medium ${
                                cand.availability.toLowerCase().includes('inmediata')
                                  ? 'text-[#16A34A]'
                                  : 'text-amber-700'
                              }`}
                            >
                              {cand.availability}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {jobMatchPct !== null ? (
                      <div className="text-right shrink-0">
                        <div
                          className={`px-2.5 py-1 rounded-lg border font-mono text-xs font-bold ${
                            jobEligible
                              ? 'bg-[#F0FDF4] text-[#16A34A] border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {jobMatchPct}% Ajuste
                        </div>
                        <div className="text-[10px] text-slate-500 mt-1">
                          {jobEligible ? 'Cumple requisitos' : 'Ajuste parcial'}
                        </div>
                      </div>
                    ) : cand.globalFit ? (
                      <div className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200 text-right shrink-0">
                        <div className="font-mono text-xs font-bold text-[#0C336B]">
                          {cand.globalFit}% Fit
                        </div>
                        <div className="text-[10px] text-slate-500">Cognitivo</div>
                      </div>
                    ) : null}
                  </div>

                  {/* Education & Languages */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 bg-[#F8FAFC] border border-slate-200 rounded-lg px-3.5 py-2.5">
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[#0F7E8E]" />
                      <strong>Formación:</strong> {cand.highestEducationLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Languages className="w-3.5 h-3.5 text-[#0F7E8E]" />
                      {cand.languages.join(' · ')}
                    </span>
                  </div>

                  {/* Companies Worked & Work Experience Summary */}
                  <div className="space-y-2 text-xs">
                    <div className="font-bold text-[#0C336B] flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#0F7E8E]" />
                      Empresas y Experiencia Laboral ({cand.cv.experiences.filter((e) => e.company || e.position).length})
                    </div>
                    {cand.cv.experiences.filter((e) => e.company.trim() || e.position.trim()).length === 0 ? (
                      <div className="text-slate-400 italic">Sin experiencia registrada en CV</div>
                    ) : (
                      <div className="space-y-1.5">
                        {cand.cv.experiences
                          .filter((e) => e.company.trim() || e.position.trim())
                          .slice(0, 3)
                          .map((exp) => {
                            const expDur = calculateExperienceDuration(
                              exp.startDate,
                              exp.endDate,
                              exp.isCurrent
                            );
                            return (
                              <div
                                key={exp.id}
                                className="p-2.5 rounded-lg border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                              >
                                <div>
                                  <span className="font-semibold text-[#0C336B]">
                                    {exp.position || 'Puesto especificado'}
                                  </span>{' '}
                                  <span className="text-slate-500">en</span>{' '}
                                  <span className="font-semibold text-[#0F7E8E]">
                                    {exp.company || 'Empresa no indicada'}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                  <span className="font-mono text-[11px] text-slate-500">
                                    {exp.startDate || 'Inicio'} →{' '}
                                    {exp.isCurrent ? 'Actual' : exp.endDate || 'Fin'}
                                  </span>
                                  {expDur.hasValidDates && (
                                    <span className="px-2 py-0.5 rounded border border-teal-200 bg-[#F8FAFC] font-mono text-[10px] font-bold text-[#0F7E8E]">
                                      {expDur.label}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {/* Technical Skills */}
                  <div className="space-y-1.5 text-xs">
                    <div className="font-bold text-[#0C336B] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#EAB021]" />
                      Conocimientos Técnicos
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {cand.cv.technicalSkills
                        .filter((s) => s.name.trim())
                        .map((sk) => (
                          <span
                            key={sk.id}
                            className="px-2.5 py-1 rounded border border-slate-200 bg-[#F8FAFC] text-[11px] text-slate-700"
                          >
                            <span className="font-semibold text-[#0C336B]">{sk.name}</span>{' '}
                            <span className="text-[#0F7E8E]">· {sk.level}</span>
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectedCandidate(cand)}
                      className="px-3.5 py-2 rounded-lg border border-[#0C336B] text-[#0C336B] font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Ver CV Completo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const matchedApp = jobApplications.find(
                          (a) =>
                            (a.candidateAccountId === cand.id ||
                              a.candidateEmail.toLowerCase() === cand.email.toLowerCase()) &&
                            a.employmentApplicationForm
                        );
                        const form =
                          matchedApp?.employmentApplicationForm ||
                          buildDefaultEmploymentForm(cand.cv, {
                            fullName: cand.name,
                            country: cand.country,
                            city: cand.city,
                            email: cand.email,
                          });
                        void downloadEmploymentApplicationPdf(form, {
                          jobTitle: matchedApp?.jobTitle || comparedJob?.title,
                          companyName: matchedApp?.companyName || comparedJob?.companyName,
                        });
                      }}
                      className="px-3 py-2 rounded-lg border border-[#0F7E8E] text-[#0F7E8E] font-semibold hover:bg-teal-50 inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Solicitud PDF
                    </button>
                  </div>

                  {invitedInfo ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F0FDF4] border border-emerald-200 text-[#15803D] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Invitación enviada
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleInviteCandidate(cand)}
                      className="px-3.5 py-2 rounded-lg bg-[#0C336B] text-white font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#EAB021]" />
                      {comparedJob ? 'Invitar a Vacante' : 'Contactar Candidato'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* FULL CANDIDATE CV MODAL */}
      {inspectedCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-[820px] w-full p-6 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-[#F8FAFC] border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                  {inspectedCandidate.photoUrl ? (
                    <img
                      src={inspectedCandidate.photoUrl}
                      alt={inspectedCandidate.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserCheck className="w-7 h-7 text-[#0C336B]" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#0F7E8E]">
                    {inspectedCandidate.sourceLabel} · {inspectedCandidate.city},{' '}
                    {inspectedCandidate.country}
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0C336B]">
                    {inspectedCandidate.name}
                  </h3>
                  <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap gap-x-4 gap-y-1">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-[#0F7E8E]" />
                      {inspectedCandidate.email}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#0F7E8E]" />
                      {inspectedCandidate.phone}
                    </span>
                    {inspectedCandidate.cv.general.nationalId && (
                      <span className="font-mono">
                        ID: {inspectedCandidate.cv.general.nationalId}
                      </span>
                    )}
                    <span className="font-semibold text-[#16A34A]">
                      {inspectedCandidate.availability}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectedCandidate(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar CV"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Experience List */}
            <div className="space-y-3 text-xs">
              <div className="font-display font-bold text-sm text-[#0C336B] flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#0F7E8E]" />
                Trayectoria y Experiencia Laboral ({inspectedCandidate.experienceYears} años)
              </div>
              <div className="space-y-3">
                {inspectedCandidate.cv.experiences
                  .filter((e) => e.company.trim() || e.position.trim())
                  .map((exp) => {
                    const expDur = calculateExperienceDuration(
                      exp.startDate,
                      exp.endDate,
                      exp.isCurrent
                    );
                    return (
                      <div
                        key={exp.id}
                        className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-bold text-sm text-[#0C336B]">
                            {exp.position} · <span className="text-[#0F7E8E]">{exp.company}</span>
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
                          </div>
                        </div>
                        {getExperienceFunctionsList(exp).length > 0 && (
                          <ul className="list-disc list-inside space-y-0.5 text-slate-700 leading-relaxed">
                            {getExperienceFunctionsList(exp).map((fn, fnIdx) => (
                              <li key={`${exp.id}-search-fn-${fnIdx}`}>{fn}</li>
                            ))}
                          </ul>
                        )}
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1">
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
            </div>

            {/* Academic Education */}
            <div className="space-y-2.5 text-xs">
              <div className="font-display font-bold text-sm text-[#0C336B] flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#0F7E8E]" />
                Formación Académica
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {inspectedCandidate.cv.education
                  .filter((ed) => ed.institution.trim() || ed.degreeTitle.trim())
                  .map((ed) => (
                    <div
                      key={ed.id}
                      className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-0.5"
                    >
                      <div className="text-[11px] font-semibold text-[#0F7E8E]">{ed.level}</div>
                      <div className="font-bold text-[#0C336B]">{ed.degreeTitle || ed.level}</div>
                      <div className="text-slate-600">{ed.institution}</div>
                      {(ed.startYear || ed.endYear || ed.isCurrentlyStudying) && (
                        <div className="font-mono text-[11px] text-slate-500">
                          {ed.startYear} — {ed.isCurrentlyStudying ? 'Cursando actualmente' : ed.endYear}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>

            {/* Technical Skills & Certifications */}
            <div className="space-y-2.5 text-xs">
              <div className="font-display font-bold text-sm text-[#0C336B] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#EAB021]" />
                Conocimientos Técnicos y Certificaciones
              </div>
              <div className="flex flex-wrap gap-2">
                {inspectedCandidate.cv.technicalSkills
                  .filter((s) => s.name.trim())
                  .map((sk) => (
                    <span
                      key={sk.id}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700"
                    >
                      <strong className="text-[#0C336B]">{sk.name}</strong> · {sk.level}
                    </span>
                  ))}
              </div>
              {inspectedCandidate.certifications.length > 0 && (
                <div className="text-slate-600 pt-1">
                  <strong>Certificaciones:</strong> {inspectedCandidate.certifications.join(' · ')}
                </div>
              )}
            </div>

            {/* Work References */}
            {inspectedCandidate.cv.references.some((r) => r.supervisorName.trim() || r.company.trim()) && (
              <div className="space-y-2 text-xs">
                <div className="font-display font-bold text-sm text-[#0C336B]">
                  Referencias Laborales
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {inspectedCandidate.cv.references
                    .filter((r) => r.supervisorName.trim() || r.company.trim())
                    .map((ref) => (
                      <div
                        key={ref.id}
                        className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200"
                      >
                        <div className="font-bold text-[#0C336B]">{ref.supervisorName}</div>
                        <div className="text-slate-600">{ref.company}</div>
                        <div className="font-mono text-[#0F7E8E] mt-0.5">{ref.phone}</div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const matchedApp = jobApplications.find(
                    (a) =>
                      (a.candidateAccountId === inspectedCandidate.id ||
                        a.candidateEmail.toLowerCase() ===
                          inspectedCandidate.email.toLowerCase()) &&
                      a.employmentApplicationForm
                  );
                  const form =
                    matchedApp?.employmentApplicationForm ||
                    buildDefaultEmploymentForm(inspectedCandidate.cv, {
                      fullName: inspectedCandidate.name,
                      country: inspectedCandidate.country,
                      city: inspectedCandidate.city,
                      email: inspectedCandidate.email,
                    });
                  void downloadEmploymentApplicationPdf(form, {
                    jobTitle: matchedApp?.jobTitle || comparedJob?.title,
                    companyName: matchedApp?.companyName || comparedJob?.companyName,
                  });
                }}
                className="px-4 py-2 rounded-lg border border-[#0F7E8E] text-[#0F7E8E] text-xs font-semibold hover:bg-teal-50 inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar Solicitud RHR-01 (PDF)
              </button>
              <button
                type="button"
                onClick={() => setInspectedCandidate(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  handleInviteCandidate(inspectedCandidate);
                  setInspectedCandidate(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5 text-[#EAB021]" />
                {comparedJob ? `Invitar a "${comparedJob.title}"` : 'Contactar / Invitar a Proceso'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
