import React, { useState } from 'react';
import { BarChart3, CheckCircle2, Flag } from 'lucide-react';
import { KPIS_DATA, ROADMAP_PHASES } from '../../data/optimumData';

export const RoadmapKpisSection: React.FC = () => {
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>(ROADMAP_PHASES[0].id);

  return (
    <div className="space-y-8">
      {/* Section 7: 3-Phase Implementation Roadmap */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-[#16A34A]">
              07. Roadmap de Implementación & Despliegue
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B] mt-0.5">
              Plan de Ejecución en 3 Fases: De MVP Honduras a Líder Centroamericano
            </h2>
          </div>
          <Flag className="w-5 h-5 text-[#0C336B] shrink-0" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {ROADMAP_PHASES.map((phase) => {
            const isSelected = phase.id === selectedPhaseId;
            return (
              <div
                key={phase.id}
                onClick={() => setSelectedPhaseId(phase.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedPhaseId(phase.id);
                }}
                className={`rounded-xl p-5 border cursor-pointer transition-colors flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#F8FAFC] border-[#0C336B] ring-1 ring-[#0C336B]'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#16A34A]">{phase.phase}</span>
                    <span className="text-[11px] font-mono text-slate-500">{phase.timeframe}</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#0C336B] mt-2">
                    {phase.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{phase.objective}</p>

                  <ul className="mt-4 space-y-2 text-xs text-slate-700">
                    {phase.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-200 text-xs">
                  <span className="font-semibold text-[#0C336B]">Criterio de Éxito: </span>
                  <span className="text-slate-600">{phase.successGate}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 8: Management KPIs */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-[#16A34A]">
              08. Indicadores de Gestión (KPIs Estratégicos de Talento)
            </div>
            <h3 className="font-display text-lg font-bold text-[#0C336B] mt-0.5">
              Impacto Cuantificable frente al Benchmark Tradicional de Centroamérica
            </h3>
          </div>
          <BarChart3 className="w-5 h-5 text-[#16A34A] shrink-0" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Indicador KPI</th>
                <th className="py-3 px-4">Fórmula de Cálculo</th>
                <th className="py-3 px-4 text-right">Mercado Actual CA</th>
                <th className="py-3 px-4 text-right">Meta Optimum Talent</th>
                <th className="py-3 px-4 text-right">Mejora</th>
                <th className="py-3 px-6">Responsable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {KPIS_DATA.map((kpi) => (
                <tr key={kpi.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-6 font-semibold text-[#0C336B]">{kpi.name}</td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600 max-w-xs">
                    {kpi.formula}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-500">
                    {kpi.currentBaselineCA}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#0C336B]">
                    {kpi.optimumTarget}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#16A34A]">
                    {kpi.improvementDelta}
                  </td>
                  <td className="py-3.5 px-6 text-slate-600">{kpi.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
