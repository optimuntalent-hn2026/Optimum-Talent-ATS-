import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Filter,
  Gamepad2,
  GraduationCap,
  Search,
  SlidersHorizontal,
  UserCheck,
  Video,
} from 'lucide-react';
import {
  ACADEMY_COURSES,
  ASSESSMENTS_CATALOG,
  CANDIDATES_DATA,
  VACANCIES_DATA,
} from '../../data/optimumData';
import { AcademyCourse, CandidateProfile, ProfileRole, VacancyTarget } from '../../types/optimum';

type ModuleTab =
  | 'portales'
  | 'talent-pool'
  | 'evaluaciones'
  | 'matching-ia'
  | 'academia';

interface PlatformModulesSectionProps {
  profileRole?: ProfileRole;
}

const COGNITIVE_CHALLENGES = [
  {
    id: 1,
    prompt: 'Reto de Atención al Detalle: ¿Qué código es exactamente idéntico al patrón maestro [HN-409-TX]?',
    options: ['HN-409-XT', 'HN-409-TX', 'HN-490-TX', 'HM-409-TX'],
    answer: 'HN-409-TX',
  },
  {
    id: 2,
    prompt: 'Agilidad Lógica: En una secuencia de rotación de turnos [4, 9, 19, 39, ?], ¿qué valor sigue?',
    options: ['59', '78', '79', '81'],
    answer: '79',
  },
  {
    id: 3,
    prompt: 'Decisión bajo Presión: Un cliente clave reporta caída de SLA mientras vence un cierre mensual. Prioridad:',
    options: [
      'Posponer al cliente hasta mañana',
      'Contener incidente SLA con soporte y delegar validación previa del cierre',
      'Responder el correo sin escalar el fallo técnico',
      'Esperar instrucción formal por escrito',
    ],
    answer: 'Contener incidente SLA con soporte y delegar validación previa del cierre',
  },
];

function computeAiCompatibility(
  candidate: CandidateProfile,
  vacancy: VacancyTarget,
  weights: {
    exp: number;
    skills: number;
    edu: number;
    certs: number;
    psych: number;
    culture: number;
  }
) {
  const totalW =
    weights.exp + weights.skills + weights.edu + weights.certs + weights.psych + weights.culture || 1;

  const expScore = Math.min(100, Math.round((candidate.experienceYears / Math.max(1, vacancy.minExperience)) * 88));
  const matchedSkills = vacancy.requiredSkills.filter((req) =>
    candidate.skills.some((s) => s.toLowerCase().includes(req.toLowerCase()) || req.toLowerCase().includes(s.toLowerCase()))
  );
  const skillsScore = Math.round((matchedSkills.length / Math.max(1, vacancy.requiredSkills.length)) * 100);
  const eduScore = candidate.education.toLowerCase().includes('maestría') || candidate.education.toLowerCase().includes('mba') ? 96 : 84;
  const certMatched = vacancy.requiredCertifications.some((rc) =>
    candidate.certifications.some((cc) => cc.toLowerCase().includes(rc.split(' ')[0].toLowerCase()))
  );
  const certsScore = certMatched ? 95 : candidate.certifications.length > 0 ? 74 : 50;
  const psychScore = Math.round(
    (candidate.gamifiedCognitive.cognitiveAgility + candidate.technicalScores.emotionalIntel + candidate.bigFive.C) / 3
  );
  const cultureScore = candidate.culturalFit;

  const weighted =
    (expScore * weights.exp +
      skillsScore * weights.skills +
      eduScore * weights.edu +
      certsScore * weights.certs +
      psychScore * weights.psych +
      cultureScore * weights.culture) /
    totalW;

  return {
    total: Math.round(weighted),
    breakdown: {
      expScore,
      skillsScore,
      eduScore,
      certsScore,
      psychScore,
      cultureScore,
    },
    matchedSkills,
  };
}

export const PlatformModulesSection: React.FC<PlatformModulesSectionProps> = ({
  profileRole = 'master',
}) => {
  const [activeTab, setActiveTab] = useState<ModuleTab>('evaluaciones');

  // Talent Pool state
  const [tpCity, setTpCity] = useState<string>('Todas');
  const [tpMinExp, setTpMinExp] = useState<number>(0);
  const [tpMaxSalary, setTpMaxSalary] = useState<number>(5000);
  const [tpLanguage, setTpLanguage] = useState<string>('Todos');
  const [tpSearch, setTpSearch] = useState<string>('');

  // Academy state
  const [courses, setCourses] = useState<AcademyCourse[]>(ACADEMY_COURSES);
  const [courseFilter, setCourseFilter] = useState<string>('Todos');

  // Assessments & Mini-Game state
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>(ASSESSMENTS_CATALOG[0].id);
  const [gameStep, setGameStep] = useState<number>(0);
  const [gameCorrect, setGameCorrect] = useState<number>(0);
  const [gameFinished, setGameFinished] = useState<boolean>(false);

  // Matching IA simulator state
  const [selectedVacancyId, setSelectedVacancyId] = useState<string>(VACANCIES_DATA[0].id);
  const [weights, setWeights] = useState({
    exp: 20,
    skills: 25,
    edu: 10,
    certs: 15,
    psych: 15,
    culture: 15,
  });

  const filteredPool = useMemo(() => {
    return CANDIDATES_DATA.filter((c) => {
      if (tpCity !== 'Todas' && c.city !== tpCity) return false;
      if (c.experienceYears < tpMinExp) return false;
      if (c.expectedSalaryUsd > tpMaxSalary) return false;
      if (tpLanguage !== 'Todos' && !c.languages.some((l) => l.includes(tpLanguage))) return false;
      if (tpSearch.trim()) {
        const q = tpSearch.toLowerCase();
        const hay = `${c.name} ${c.role} ${c.skills.join(' ')} ${c.certifications.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tpCity, tpMinExp, tpMaxSalary, tpLanguage, tpSearch]);

  const selectedVacancy = VACANCIES_DATA.find((v) => v.id === selectedVacancyId) || VACANCIES_DATA[0];

  const rankedMatches = useMemo(() => {
    return CANDIDATES_DATA.map((cand) => ({
      candidate: cand,
      match: computeAiCompatibility(cand, selectedVacancy, weights),
    })).sort((a, b) => b.match.total - a.match.total);
  }, [selectedVacancy, weights]);

  const selectedAssessment =
    ASSESSMENTS_CATALOG.find((a) => a.id === selectedAssessmentId) || ASSESSMENTS_CATALOG[0];

  const handleAnswerChallenge = (option: string) => {
    const current = COGNITIVE_CHALLENGES[gameStep];
    if (option === current.answer) {
      setGameCorrect((c) => c + 1);
    }
    if (gameStep + 1 >= COGNITIVE_CHALLENGES.length) {
      setGameFinished(true);
    } else {
      setGameStep((s) => s + 1);
    }
  };

  const resetChallenge = () => {
    setGameStep(0);
    setGameCorrect(0);
    setGameFinished(false);
  };

  const toggleEnroll = (courseId: string) => {
    setCourses((prev) =>
      prev.map((c) =>
        c.id === courseId
          ? { ...c, enrolled: !c.enrolled, completionRate: !c.enrolled ? 10 : 0 }
          : c
      )
    );
  };

  const totalXp = courses
    .filter((c) => c.enrolled)
    .reduce((acc, c) => acc + Math.round((c.xpPoints * c.completionRate) / 100), 0);

  return (
    <div className="space-y-6">
      {/* Sub-module Segmented Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 flex items-center gap-1 overflow-x-auto">
        {[
          {
            id: 'evaluaciones' as ModuleTab,
            label: 'Evaluaciones Gamificadas & Psicometría',
            roles: ['master', 'company', 'candidate'],
          },
          {
            id: 'talent-pool' as ModuleTab,
            label: 'Talent Pool Inteligente',
            roles: ['master', 'company'],
          },
          {
            id: 'matching-ia' as ModuleTab,
            label: 'Motor de Matching IA',
            roles: ['master', 'company'],
          },
          {
            id: 'academia' as ModuleTab,
            label: 'Academia Optimum Talent',
            roles: ['master', 'candidate'],
          },
          {
            id: 'portales' as ModuleTab,
            label: 'Portales (Candidato / Empresa / Reclutador)',
            roles: ['master'],
          },
        ]
          .filter((tab) => tab.roles.includes(profileRole))
          .map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[#0C336B] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
      </div>

      {/* TAB 1: GAMIFIED & PSYCHOMETRIC ASSESSMENTS (GENOMAWORK STYLE) */}
      {activeTab === 'evaluaciones' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="px-2 pb-2 text-xs font-semibold text-[#0C336B] border-b border-slate-100">
                Batería Oficial de Evaluaciones ({ASSESSMENTS_CATALOG.length} suites)
              </div>
              {ASSESSMENTS_CATALOG.map((item) => {
                const active = item.id === selectedAssessment.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedAssessmentId(item.id)}
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                      active
                        ? 'bg-[#0C336B] text-white border-[#0C336B]'
                        : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{item.name}</span>
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          active ? 'text-[#EAB021]' : 'text-slate-500'
                        }`}
                      >
                        {item.durationMin} min
                      </span>
                    </div>
                    <div className={`text-xs mt-1 ${active ? 'text-slate-200' : 'text-slate-500'}`}>
                      {item.category} · Confiabilidad α = {item.reliabilityAlpha}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs font-medium text-[#0F7E8E]">{selectedAssessment.category}</div>
                  <h3 className="font-display text-xl font-bold text-[#0C336B] mt-0.5">
                    {selectedAssessment.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    {selectedAssessment.description}
                  </p>
                </div>
                <div className="text-right font-mono">
                  <div className="text-xs text-slate-500">Alfa de Cronbach</div>
                  <div className="text-lg font-bold text-[#0C336B] tabular-nums">
                    {selectedAssessment.reliabilityAlpha}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-3">
                  Dimensiones Evaluadas &amp; Benchmark Candidato Top Quartile
                </div>
                <div className="space-y-3">
                  {selectedAssessment.sampleBenchmark.map((b) => (
                    <div key={b.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-800">{b.label}</span>
                        <span className="font-mono font-semibold text-[#0C336B] tabular-nums">
                          {b.score} / 100
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0F7E8E] rounded-full transition-all duration-300"
                          style={{ width: `${b.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <span>Evaluación móvil sin sesgos de CV · Compatible con WhatsApp Bot</span>
                <span className="font-mono text-[#0C336B] font-medium">Baremos Regionales CA-2026</span>
              </div>
            </div>
          </div>

          {/* Interactive Gamified Neuroscience Mini-Assessment Simulator */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <Gamepad2 className="w-5 h-5 text-[#EAB021]" />
                <div>
                  <h3 className="font-display font-bold text-base text-[#0C336B]">
                    Demo Interactiva: Reto Cognitivo Gamificado (Estilo Genomawork)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Experimenta cómo los candidatos responden dinámicas cortas de neurociencia en lugar de formularios tediosos
                  </p>
                </div>
              </div>
              <div className="font-mono text-xs text-[#0F7E8E] font-semibold tabular-nums">
                {gameFinished ? 'Completado' : `Reto ${gameStep + 1} de ${COGNITIVE_CHALLENGES.length}`}
              </div>
            </div>

            {!gameFinished ? (
              <div className="space-y-4">
                <div className="text-sm font-semibold text-[#0C336B]">
                  {COGNITIVE_CHALLENGES[gameStep].prompt}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {COGNITIVE_CHALLENGES[gameStep].options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswerChallenge(opt)}
                      className="text-left p-3.5 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-[#0C336B] hover:text-white hover:border-[#0C336B] text-xs font-medium transition-colors"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-lg bg-[#F0FDF4] border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#16A34A]">Perfil Cognitivo Generado</div>
                  <div className="font-display text-lg font-bold text-[#0C336B] mt-0.5 tabular-nums">
                    Precisión: {Math.round((gameCorrect / COGNITIVE_CHALLENGES.length) * 100)}% ({gameCorrect}/{COGNITIVE_CHALLENGES.length} aciertos)
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Este puntaje alimenta automáticamente el Genoma del Candidato dentro de Optimum Talent ATS+ sin sesgos demográficos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetChallenge}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0C336B] rounded-lg hover:bg-[#0F7E8E] shrink-0"
                >
                  Reiniciar Reto
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: INTERACTIVE TALENT POOL */}
      {activeTab === 'talent-pool' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0C336B]">
                  Talent Pool Inteligente Centroamérica
                </h3>
                <p className="text-xs text-slate-500">
                  Filtra en tiempo real por experiencia, ciudad, banda salarial, competencias, idiomas y certificaciones
                </p>
              </div>
              <div className="text-xs font-mono text-slate-600 tabular-nums">
                {filteredPool.length} de {CANDIDATES_DATA.length} perfiles verificados
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={tpSearch}
                  onChange={(e) => setTpSearch(e.target.value)}
                  placeholder="Competencia, rol o cert..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>

              <select
                value={tpCity}
                onChange={(e) => setTpCity(e.target.value)}
                aria-label="Filtrar por ciudad"
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
              >
                <option value="Todas">Ciudad: Todas (Regional)</option>
                <option value="Tegucigalpa">Tegucigalpa (HN)</option>
                <option value="San Pedro Sula">San Pedro Sula (HN)</option>
                <option value="Ciudad de Guatemala">Ciudad de Guatemala (GT)</option>
                <option value="San José">San José (CR)</option>
                <option value="San Salvador">San Salvador (SV)</option>
              </select>

              <select
                value={tpMinExp}
                onChange={(e) => setTpMinExp(Number(e.target.value))}
                aria-label="Filtrar por experiencia mínima"
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
              >
                <option value={0}>Experiencia: Cualquiera</option>
                <option value={3}>3+ años</option>
                <option value={5}>5+ años</option>
                <option value={7}>7+ años (Senior)</option>
              </select>

              <select
                value={tpMaxSalary}
                onChange={(e) => setTpMaxSalary(Number(e.target.value))}
                aria-label="Filtrar por banda salarial máxima"
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
              >
                <option value={5000}>Salario: Hasta $5,000 USD</option>
                <option value={3500}>Hasta $3,500 USD</option>
                <option value={2500}>Hasta $2,500 USD</option>
              </select>

              <select
                value={tpLanguage}
                onChange={(e) => setTpLanguage(e.target.value)}
                aria-label="Filtrar por idioma"
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
              >
                <option value="Todos">Idioma: Todos</option>
                <option value="Inglés (C1)">Inglés Avanzado (C1)</option>
                <option value="Inglés (B2)">Inglés Intermedio (B2)</option>
                <option value="Portugués">Portugués</option>
              </select>
            </div>
          </div>

          {filteredPool.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <Filter className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold text-slate-800">
                Ningún candidato coincide con los filtros actuales
              </div>
              <p className="text-xs text-slate-500">
                Amplía la banda salarial o selecciona todas las ciudades de Centroamérica.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTpCity('Todas');
                  setTpMinExp(0);
                  setTpMaxSalary(5000);
                  setTpLanguage('Todos');
                  setTpSearch('');
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0C336B] rounded-lg"
              >
                Restablecer filtros
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Candidato</th>
                    <th className="py-3 px-4">Ubicación</th>
                    <th className="py-3 px-4 text-right">Exp.</th>
                    <th className="py-3 px-4 text-right">Expectativa</th>
                    <th className="py-3 px-4">Competencias &amp; Certificaciones</th>
                    <th className="py-3 px-4">Neuro / DISC</th>
                    <th className="py-3 px-4">Idiomas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {filteredPool.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={c.avatarUrl}
                            alt={c.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <div className="font-semibold text-[#0C336B]">{c.name}</div>
                            <div className="text-slate-500">{c.role}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {c.city} · {c.country}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                        {c.experienceYears} años
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#0C336B]">
                        ${c.expectedSalaryUsd.toLocaleString()} USD
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="text-slate-800 font-medium">{c.skills.slice(0, 3).join(' · ')}</div>
                        <div className="text-slate-500 mt-0.5 truncate">{c.certifications.join(' / ')}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        <span className="font-mono font-semibold text-[#16A34A]">
                          {c.gamifiedCognitive.globalFit}%
                        </span>{' '}
                        · {c.discProfile.label.split(' ')[0]}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{c.languages.join(' · ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: AI MATCHING ENGINE SIMULATOR */}
      {activeTab === 'matching-ia' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#0F7E8E]" />
              <h3 className="font-display font-bold text-base text-[#0C336B]">
                Simulador del Motor de Matching IA
              </h3>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Vacante Objetivo para Evaluación
              </label>
              <select
                value={selectedVacancyId}
                onChange={(e) => setSelectedVacancyId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {VACANCIES_DATA.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title} · {v.city}
                  </option>
                ))}
              </select>
              <div className="text-xs text-slate-500 mt-1.5">
                Competencias clave: {selectedVacancy.requiredSkills.join(' · ')}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-700">
                Ponderación Algorítmica Multicriterio (Ajuste en Vivo)
              </div>
              {[
                { key: 'exp' as const, label: 'Experiencia Comprobada' },
                { key: 'skills' as const, label: 'Competencias Técnicas y Blandas' },
                { key: 'edu' as const, label: 'Estudios Formales' },
                { key: 'certs' as const, label: 'Certificaciones Verificadas' },
                { key: 'psych' as const, label: 'Neurociencia Gamificada + DISC' },
                { key: 'culture' as const, label: 'Ajuste a Cultura Organizacional' },
              ].map((w) => (
                <div key={w.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-700">{w.label}</span>
                    <span className="font-mono font-semibold text-[#0C336B] tabular-nums">
                      Peso {weights[w.key]}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={5}
                    value={weights[w.key]}
                    onChange={(e) =>
                      setWeights((prev) => ({ ...prev, [w.key]: Number(e.target.value) }))
                    }
                    className="w-full accent-[#0F7E8E]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-display font-bold text-base text-[#0C336B]">
                  Ranking Explicable de Compatibilidad
                </h3>
                <p className="text-xs text-slate-500">
                  Recálculo determinístico en tiempo real sobre {selectedVacancy.company}
                </p>
              </div>
              <Cpu className="w-5 h-5 text-[#0F7E8E]" />
            </div>

            <div className="divide-y divide-slate-200">
              {rankedMatches.map(({ candidate, match }, idx) => (
                <div key={candidate.id} className="py-4 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-slate-400 w-5 shrink-0 tabular-nums">
                      #{idx + 1}
                    </span>
                    <img
                      src={candidate.avatarUrl}
                      alt={candidate.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0C336B] truncate">{candidate.name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {candidate.role} · {candidate.city}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
                        Exp {match.breakdown.expScore}% · Skills {match.breakdown.skillsScore}% · Neuro/Psic {match.breakdown.psychScore}% · Cultura {match.breakdown.cultureScore}%
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div
                        className={`font-display text-xl font-bold tabular-nums ${
                          match.total >= 85 ? 'text-[#16A34A]' : 'text-[#0C336B]'
                        }`}
                      >
                        {match.total}%
                      </div>
                      <div className="text-[11px] text-slate-500">Compatibilidad</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ACADEMIA OPTIMUM TALENT */}
      {activeTab === 'academia' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <GraduationCap className="w-6 h-6 text-[#EAB021] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-bold text-[#0C336B]">
                  Academia Optimum Talent — LMS Corporativo &amp; Gamificación
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Cursos, microlearning de 15 min, rutas por puesto y certificaciones con verificación criptográfica SHA-256.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-6 shrink-0 font-mono">
              <div>
                <div className="text-[11px] text-slate-500">Puntos Gamificación</div>
                <div className="text-xl font-bold text-[#D99B16] tabular-nums">{totalXp.toLocaleString()} XP</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Cursos Activos</div>
                <div className="text-xl font-bold text-[#0C336B] tabular-nums">
                  {courses.filter((c) => c.enrolled).length} / {courses.length}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg w-fit overflow-x-auto">
            {['Todos', 'Curso', 'Certificación', 'Microlearning', 'Ruta de Aprendizaje'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setCourseFilter(f)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  courseFilter === f ? 'bg-[#0C336B] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses
              .filter((c) => courseFilter === 'Todos' || c.format === courseFilter)
              .map((course) => (
                <div
                  key={course.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{course.format} · {course.level}</span>
                      <span className="font-mono tabular-nums">{course.durationHours}h · {course.xpPoints} XP</span>
                    </div>
                    <h4 className="font-display font-bold text-sm text-[#0C336B] mt-2 leading-snug">
                      {course.title}
                    </h4>
                    <div className="text-xs text-slate-500 mt-1.5">
                      Competencias: {course.skillsCovered.join(' · ')}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600">Avance</span>
                        <span className="font-mono font-semibold tabular-nums text-[#0C336B]">
                          {course.completionRate}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#EAB021] rounded-full transition-all"
                          style={{ width: `${course.completionRate}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleEnroll(course.id)}
                      className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
                        course.enrolled
                          ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                          : 'bg-[#0C336B] text-white hover:bg-[#0F7E8E]'
                      }`}
                    >
                      {course.completionRate === 100 ? (
                        <>
                          <Award className="w-3.5 h-3.5 text-[#16A34A]" />
                          Certificado Emitido
                        </>
                      ) : course.enrolled ? (
                        <>
                          <BookOpen className="w-3.5 h-3.5" />
                          En Progreso (Cancelar)
                        </>
                      ) : (
                        'Inscribirse en Ruta'
                      )}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 5: THREE CORE PORTALS */}
      {activeTab === 'portales' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="w-5 h-5 text-[#0F7E8E]" />
                  <h3 className="font-display font-bold text-base text-[#0C336B]">Portal de Candidatos</h3>
                </div>
                <span className="text-xs font-mono text-slate-500">B2C</span>
              </div>
              <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                Pasaporte profesional reutilizable con postulación vía WhatsApp/QR y retos gamificados sin sesgos.
              </p>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-700">
                {[
                  'Registro ágil vía WhatsApp Bot, QR en sucursales, LinkedIn o CV PDF',
                  'Pruebas gamificadas de neurociencia cognitiva con baja deserción',
                  'Historial laboral verificado, certificaciones y portafolio multimedia',
                  'Video presentación asíncrona (hasta 120 segundos)',
                  'Bóveda de gestión documental (Identidad, RTN, Antecedentes, Títulos)',
                  'Dashboard personal con trazabilidad transparente y cursos sugeridos',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Acceso 100% gratuito para talento</span>
              <Video className="w-4 h-4 text-slate-400" />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <Briefcase className="w-5 h-5 text-[#0C336B]" />
                  <h3 className="font-display font-bold text-base text-[#0C336B]">Portal Empresarial</h3>
                </div>
                <span className="text-xs font-mono text-slate-500">B2B</span>
              </div>
              <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                Centro de gobierno corporativo para gerencias de área, finanzas y dirección de RRHH.
              </p>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-700">
                {[
                  'Sitio de empleo personalizado (Employer Branding) + multiposting',
                  'ATS+ completo con flujos de aprobación y Genoma del Cargo',
                  'Pipeline visual con control de SLA y score predictivo de desempeño',
                  'Evaluaciones gamificadas, psicométricas y técnicas integradas',
                  'Generación de cartas oferta digitales con firma electrónica',
                  'Dashboard ejecutivo con rotación, costos y ROI por departamento',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Gobernanza Multi-Sede · RBAC</span>
              <span className="font-mono">Azure AD SSO</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <ClipboardCheck className="w-5 h-5 text-[#EAB021]" />
                  <h3 className="font-display font-bold text-base text-[#0C336B]">Portal de Reclutadores</h3>
                </div>
                <span className="text-xs font-mono text-slate-500">ATS+ Ops</span>
              </div>
              <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                Espacio operativo de alta velocidad diseñado para equipos de selección y headhunters.
              </p>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-700">
                {[
                  'Gestión centralizada de procesos con captación por QR y WhatsApp',
                  'Criba predictiva IA y comparación lado a lado contra Genoma del Puesto',
                  'KPIs individuales: conversión, tasa de finalización y velocidad de cierre',
                  'Comunicación masiva y automatizada por WhatsApp Business y correo',
                  'Agenda inteligente sincronizada con Outlook, Teams, Meet y Zoom',
                  'Reportes ejecutivos de terna finalista listos en PDF para gerentes',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Productividad +143% por reclutador</span>
              <span className="font-mono">WhatsApp API</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
