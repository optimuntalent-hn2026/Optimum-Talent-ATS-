import React, { useState } from 'react';
import { ArrowRight, CheckSquare, FileCode2, GitBranch, ListChecks } from 'lucide-react';
import {
  FUNCTIONAL_REQUIREMENTS,
  NON_FUNCTIONAL_REQUIREMENTS,
  USE_CASES,
  USER_STORIES,
} from '../../data/optimumData';

type DeliverableTab = 'flujos' | 'historias' | 'casos' | 'requisitos';

const FLOW_DIAGRAMS = [
  {
    title: 'Flujo 01 · Atracción, Parsing IA y Matching Explicable',
    steps: [
      'Publicación Vacante (.NET 9)',
      'Postulación / LinkedIn Import',
      'Parsing Document Intelligence (<4s)',
      'Cálculo Vectorial + Psicometría',
      'Ranking Auditado en Kanban',
    ],
  },
  {
    title: 'Flujo 02 · Evaluación Omnicanal & Entrevista por Panel',
    steps: [
      'Disparo WhatsApp Business API',
      'Suite DISC + Big Five + Técnica',
      'Validación Umbral Automático',
      'Sync Calendario Outlook / Meet',
      'Scorecard Colaborativo & Oferta',
    ],
  },
  {
    title: 'Flujo 03 · Brecha de Competencias -> Academia Optimum Talent',
    steps: [
      'Detección Brecha <75% en Rol',
      'Sugerencia IA Ruta Aprendizaje',
      'Microlearning + Práctica Gamificada',
      'Certificación Verificable SHA-256',
      'Actualización Score Talent Pool',
    ],
  },
];

export const DeliverablesSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DeliverableTab>('flujos');
  const [epicFilter, setEpicFilter] = useState<string>('Todas');

  const epics = ['Todas', ...Array.from(new Set(USER_STORIES.map((u) => u.epic)))];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#16A34A]">
            10. Entregables de Ingeniería de Software & Dossier de Inversión
          </div>
          <h2 className="font-display text-xl font-bold text-[#0C336B] mt-0.5">
            Especificación Funcional, Diagramas de Flujo, Casos de Uso e Historias
          </h2>
        </div>
        <div className="text-xs font-mono text-slate-600">Listo para Sprint 0 · Azure DevOps</div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-2 flex items-center gap-1 overflow-x-auto">
        {[
          { id: 'flujos' as DeliverableTab, label: 'Diagramas de Flujo', icon: GitBranch },
          { id: 'historias' as DeliverableTab, label: 'Historias de Usuario', icon: ListChecks },
          { id: 'casos' as DeliverableTab, label: 'Casos de Uso', icon: FileCode2 },
          { id: 'requisitos' as DeliverableTab, label: 'Requisitos Funcionales y No Funcionales', icon: CheckSquare },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-[#0C336B] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: FLOW DIAGRAMS */}
      {activeTab === 'flujos' && (
        <div className="space-y-4">
          {FLOW_DIAGRAMS.map((flow) => (
            <div key={flow.title} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-display font-bold text-sm text-[#0C336B]">{flow.title}</h3>
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
                {flow.steps.map((step, idx) => (
                  <React.Fragment key={step}>
                    <div className="flex-1 p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-slate-800 text-center">
                      <div className="font-mono text-[10px] text-[#16A34A] mb-1">Paso 0{idx + 1}</div>
                      {step}
                    </div>
                    {idx < flow.steps.length - 1 && (
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 self-center rotate-90 md:rotate-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: USER STORIES */}
      {activeTab === 'historias' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <h3 className="font-display font-bold text-base text-[#0C336B]">
              Backlog Inicial de Historias de Usuario
            </h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {epics.map((ep) => (
                <button
                  key={ep}
                  type="button"
                  onClick={() => setEpicFilter(ep)}
                  className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                    epicFilter === ep ? 'bg-white text-[#0C336B] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {ep}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {USER_STORIES.filter((u) => epicFilter === 'Todas' || u.epic === epicFilter).map((hu) => (
              <div key={hu.id} className="py-4 first:pt-1 last:pb-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#0C336B]">
                    {hu.id} · {hu.epic} · Rol: {hu.role}
                  </span>
                  <span className="font-mono text-[#16A34A] font-semibold">Prioridad {hu.priority}</span>
                </div>
                <p className="text-sm font-medium text-slate-900">{hu.story}</p>
                <p className="text-xs text-slate-600">
                  <strong className="text-slate-800">Criterio de Aceptación:</strong> {hu.acceptanceCriteria}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: USE CASES */}
      {activeTab === 'casos' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {USE_CASES.map((uc) => (
            <section key={uc.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="pb-3 border-b border-slate-200">
                <div className="font-mono text-xs text-[#16A34A] font-bold">
                  {uc.id} · Actor: {uc.actor}
                </div>
                <h3 className="font-display font-bold text-base text-[#0C336B] mt-1">{uc.title}</h3>
              </div>
              <div className="text-xs text-slate-600">
                <strong className="text-slate-800">Precondición:</strong> {uc.precondition}
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-800 mb-2">Flujo Principal</div>
                <ol className="space-y-1.5 text-xs text-slate-700 list-decimal list-inside">
                  {uc.mainFlow.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-700">
                <strong className="text-[#0C336B]">Postcondición:</strong> {uc.postcondition}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 4: FUNCTIONAL & NON-FUNCTIONAL REQUIREMENTS */}
      {activeTab === 'requisitos' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-[#0C336B] pb-3 border-b border-slate-200">
              Requisitos Funcionales (RF)
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              {FUNCTIONAL_REQUIREMENTS.map((rf) => (
                <div key={rf.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="font-mono font-bold text-[#0C336B]">
                    {rf.id} · {rf.module}
                  </div>
                  <p className="text-slate-600 mt-1 leading-relaxed">{rf.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-[#0C336B] pb-3 border-b border-slate-200">
              Requisitos No Funcionales (RNF)
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              {NON_FUNCTIONAL_REQUIREMENTS.map((rnf) => (
                <div key={rnf.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="font-mono font-bold text-[#16A34A]">
                    {rnf.id} · {rnf.category}
                  </div>
                  <p className="text-slate-600 mt-1 leading-relaxed">{rnf.spec}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
