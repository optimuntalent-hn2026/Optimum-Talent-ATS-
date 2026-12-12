import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  BrainCircuit,
  FileSearch,
  MessageSquareText,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

type AiFeatureTab = 'jd-generator' | 'interview-guide' | 'cv-parser' | 'gaps-turnover';

const JD_TEMPLATES: Record<string, { title: string; mission: string; reqs: string[]; disc: string }> = {
  'Analista Power BI': {
    title: 'Especialista Senior en Inteligencia de Negocios & Power BI',
    mission:
      'Diseñar modelos analíticos escalables en SQL Server y Power BI para optimizar la rentabilidad comercial y operativa en la región centroamericana.',
    reqs: [
      '4+ años diseñando modelos estrella, DAX avanzado y ETL en Azure / SQL Server.',
      'Experiencia comprobada presentando tableros ejecutivos a gerencias financieras.',
      'Certificación Microsoft PL-300 deseable y dominio de Excel Avanzado.',
    ],
    disc: 'Perfil ideal C/D (Analítico con orientación a resultados).',
  },
  'Gerente Comercial B2B': {
    title: 'Gerente Regional de Ventas Corporativas B2B',
    mission:
      'Liderar la expansión de cartera empresarial en Honduras y Guatemala cumpliendo cuotas trimestrales con venta consultiva de alto valor.',
    reqs: [
      '6+ años en ventas consultivas B2B liderando equipos de 5 a 15 ejecutivos.',
      'Dominio de CRM, proyecciones de pipeline y negociación de contratos SLA.',
      'Inglés intermedio-avanzado y disponibilidad para viajes regionales.',
    ],
    disc: 'Perfil ideal D/I (Impulsor comercial con alta persuasión).',
  },
  'Supervisor CX': {
    title: 'Supervisor de Operaciones & Experiencia al Cliente (CX)',
    mission:
      'Garantizar niveles de servicio SLA > 92% y NPS > 65 liderando células de atención omnicanal con enfoque en retención.',
    reqs: [
      '3+ años supervisando operaciones de Contact Center o Servicio al Cliente.',
      'Dominio de indicadores AHT, CSAT, FCR y coaching basado en empatía.',
      'Inglés B2/C1 deseable para cuentas regionales.',
    ],
    disc: 'Perfil ideal I/S (Relacional, empático y constante).',
  },
};

export const AiEngineSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AiFeatureTab>('jd-generator');
  const [selectedRole, setSelectedRole] = useState<string>('Analista Power BI');
  const [selectedCountry, setSelectedCountry] = useState<string>('Honduras (Tegucigalpa / SPS)');

  const jd = JD_TEMPLATES[selectedRole];

  return (
    <div className="space-y-6">
      {/* 8 AI Capabilities Overview Grid */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-[#16A34A]">
              05. Inteligencia Artificial Aplicada · Azure OpenAI + Copilot Studio
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B] mt-0.5">
              8 Capacidades Nativas de IA Explicable en el Ciclo de Talento
            </h2>
          </div>
          <BrainCircuit className="w-6 h-6 text-[#0C336B] shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 text-xs">
          {[
            { name: '1. Matching Automático', desc: 'Cálculo vectorial y ponderado entre vacante, competencias, psicometría y cultura.' },
            { name: '2. Ranking de Candidatos', desc: 'Ordenamiento auditable de postulantes con explicación clara de fortalezas y riesgos.' },
            { name: '3. Generación de Puestos (JD)', desc: 'Redacción instantánea alineada a normativa laboral y tabuladores de Centroamérica.' },
            { name: '4. Generación de Entrevistas', desc: 'Guías conductuales STAR y técnicas adaptadas a las brechas del candidato.' },
            { name: '5. Análisis de CV (Parsing)', desc: 'Extracción semántica de PDF/DOCX a entidades SQL en menos de 4 segundos.' },
            { name: '6. Brechas de Competencias', desc: 'Identificación automática de déficits técnicos o blandos frente al puesto ideal.' },
            { name: '7. Predicción de Rotación', desc: 'Scoring de riesgo temprano basado en ajuste DISC, salario de mercado y clima.' },
            { name: '8. Recomendación de Cursos', desc: 'Asignación inteligente de rutas en Academia Optimum Talent para cerrar brechas.' },
          ].map((cap) => (
            <div key={cap.name} className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <div className="font-display font-bold text-sm text-[#0C336B]">{cap.name}</div>
              <p className="text-slate-600 mt-1.5 leading-relaxed">{cap.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive AI Workbench */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-2 border-b border-slate-200 flex items-center gap-1 overflow-x-auto bg-[#F8FAFC]">
          {[
            { id: 'jd-generator' as AiFeatureTab, label: 'Generador de Puestos (JD)' },
            { id: 'interview-guide' as AiFeatureTab, label: 'Generador de Entrevistas' },
            { id: 'cv-parser' as AiFeatureTab, label: 'Análisis Estructurado de CV' },
            { id: 'gaps-turnover' as AiFeatureTab, label: 'Brechas, Rotación & Academia' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-[#0C336B] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'jd-generator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Perfil / Cargo Base
                  </label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {Object.keys(JD_TEMPLATES).map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mercado & Normativa Local
                  </label>
                  <select
                    value={selectedCountry}
                    onChange={(e) => setSelectedCountry(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option>Honduras (Tegucigalpa / SPS)</option>
                    <option>Guatemala (Ciudad de Guatemala)</option>
                    <option>Costa Rica (GAM / San José)</option>
                    <option>El Salvador (Área Metropolitana)</option>
                  </select>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D]">
                  La IA calibra automáticamente lenguaje inclusivo, banda salarial sugerida y baremos psicométricos regionales.
                </div>
              </div>

              <div className="lg:col-span-8 p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <div className="text-xs font-mono text-slate-500">{selectedCountry}</div>
                    <h4 className="font-display font-bold text-base text-[#0C336B] mt-0.5">
                      {jd.title}
                    </h4>
                  </div>
                  <Sparkles className="w-4 h-4 text-[#16A34A] shrink-0" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-800 mb-1">Propósito del Puesto</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{jd.mission}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-800 mb-1.5">Requisitos & Competencias</div>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {jd.reqs.map((req) => (
                      <li key={req}>• {req}</li>
                    ))}
                  </ul>
                </div>
                <div className="pt-2 border-t border-slate-200 text-xs font-medium text-[#0C336B]">
                  {jd.disc}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'interview-guide' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0C336B]">
                <MessageSquareText className="w-4 h-4 text-[#16A34A]" />
                Guía de Entrevista Generada por IA (Método STAR + Sondeo de Brechas)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {[
                  {
                    focus: 'Competencia Técnica (Power BI / SQL)',
                    q: 'Describe el modelo de datos más complejo que optimizaste en SQL/Power BI. ¿Cómo redujiste el tiempo de actualización y qué métrica de negocio impactó?',
                    rubric: 'Nivel 5: Explica esquema estrella, particionamiento incremental y ROI cuantificado.',
                  },
                  {
                    focus: 'Sondeo de Brecha Psicométrica (Estabilidad)',
                    q: 'Tu perfil DISC muestra alta dominancia y ritmo acelerado. Cuéntame una situación donde debiste sostener un proceso operativo repetitivo sin perder precisión.',
                    rubric: 'Nivel 5: Demuestra checklists, delegación o automatización sin frustración.',
                  },
                  {
                    focus: 'Liderazgo & Inteligencia Emocional',
                    q: 'Relata un desacuerdo técnico con un gerente de finanzas o comercial. ¿Cómo manejaste la objeción y qué acuerdo lograron?',
                    rubric: 'Nivel 5: Escucha activa, datos objetivos y alineación estratégica sin conflicto.',
                  },
                ].map((item) => (
                  <div key={item.focus} className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-2">
                    <div className="font-semibold text-[#16A34A]">{item.focus}</div>
                    <p className="text-slate-800 font-medium leading-relaxed">“{item.q}”</p>
                    <div className="pt-2 border-t border-slate-200 text-slate-600">{item.rubric}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'cv-parser' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <div className="p-5 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-[#0C336B]">
                  <FileSearch className="w-4 h-4 text-[#16A34A]" />
                  Documento Origen: CV_Carlos_Mendez_2026.pdf
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Azure AI Document Intelligence extrae texto multi-columna, normaliza títulos académicos
                  centroamericanos (UNITEC, UNAH, UCR, USAC) y elimina atributos protegidos antes de puntuar.
                </p>
              </div>
              <pre className="p-4 rounded-lg bg-[#0C336B] text-slate-100 font-mono text-[11px] overflow-x-auto leading-relaxed">
{`{
  "candidate": "Carlos Méndez",
  "location": { "city": "Tegucigalpa", "country": "HN" },
  "experienceYears": 7,
  "verifiedSkills": ["Power BI", "SQL Server", "Azure Synapse", "Python"],
  "certifications": ["Microsoft PL-300", "Azure Data Engineer"],
  "languages": [{ "name": "Español", "level": "Nativo" }, { "name": "Inglés", "level": "C1" }],
  "biasMaskingApplied": true
}`}
              </pre>
            </div>
          )}

          {activeTab === 'gaps-turnover' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
              <div className="p-5 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm text-[#0C336B]">
                  <BookOpenCheck className="w-4 h-4 text-[#16A34A]" />
                  Detección de Brechas & Recomendación de Capacitación
                </div>
                <div className="p-3 bg-white border border-slate-200 rounded-lg space-y-1.5">
                  <div className="font-semibold text-slate-900">Candidata: María Hernández · Brecha en DAX Avanzado (-18%)</div>
                  <p className="text-slate-600">
                    Cumple 98% en Excel Financiero, pero requiere reforzar modelado dimensional para puesto Senior.
                  </p>
                  <div className="font-medium text-[#16A34A]">
                    Recomendación automática: Ruta "Power BI Corporativo y DAX" (16h · Academia Optimum Talent)
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm text-[#0C336B]">
                  <TrendingUp className="w-4 h-4 text-[#0C336B]" />
                  Predicción de Rotación Temprana (Retention Score)
                </div>
                <div className="p-3 bg-white border border-slate-200 rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>Cohorte Operativa Q3 · San Pedro Sula</span>
                    <span className="inline-flex items-center gap-1 text-amber-700">
                      <AlertTriangle className="w-3.5 h-3.5" /> Riesgo 14.2%
                    </span>
                  </div>
                  <p className="text-slate-600">
                    Variables predictoras: distancia de traslado, desalineación salarial del 8% y baja puntuación en Estabilidad (S).
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
