import React, { useState } from 'react';
import { Check, Target, Compass, Briefcase, Users } from 'lucide-react';
import { VALUE_PROPOSITION } from '../../data/optimumData';

export const ValuePropositionSection: React.FC = () => {
  const [selectedPersonaIdx, setSelectedPersonaIdx] = useState(0);
  const persona = VALUE_PROPOSITION.buyerPersonas[selectedPersonaIdx];

  return (
    <div className="space-y-8">
      {/* Executive Hero Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/Logo_OT_2026_render_28ef03ec.png"
                alt="Logo Corporativo Optimum Talent"
                className="w-12 h-12 rounded-lg object-contain border border-slate-200 bg-white p-1 shrink-0"
              />
              <div className="text-xs font-semibold text-[#0F7E8E]">
                Optimum Talent ATS+ · Propuesta de Valor para Honduras y Centroamérica
              </div>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0C336B] tracking-tight leading-tight [text-wrap:balance]">
              El sistema operativo integral de talento humano que supera a los portales tradicionales
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              Optimum Talent ATS+ (Attraction &amp; Talent Management System) unifica atracción multicanal
              (WhatsApp Bot, QR, multiposting), evaluaciones gamificadas basadas en neurociencia, psicometría
              DISC/Big Five, IA explicable y Academia Corporativa en una sola arquitectura empresarial.
            </p>
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-slate-100">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0C336B] mb-1.5">
                  <Target className="w-4 h-4 text-[#0F7E8E]" />
                  Misión
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{VALUE_PROPOSITION.mision}</p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0C336B] mb-1.5">
                  <Compass className="w-4 h-4 text-[#EAB021]" />
                  Visión 2029
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{VALUE_PROPOSITION.vision}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {VALUE_PROPOSITION.objetivosEstrategicos.map((obj) => (
              <div
                key={obj.code}
                className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 flex flex-col justify-between"
              >
                <div>
                  <div className="font-mono text-xs text-[#0F7E8E] font-semibold">{obj.code}</div>
                  <div className="font-display font-bold text-lg text-[#0C336B] mt-1 tabular-nums">
                    {obj.metric}
                  </div>
                  <div className="text-xs font-semibold text-slate-800 mt-1">{obj.title}</div>
                </div>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{obj.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Competitive Differentiation Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0C336B]">
              Diferenciadores Competitivos en el Mercado Centroamericano
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparativa funcional frente a LinkedIn Recruiter, Computrabajo y Tecoloco
            </p>
          </div>
          <div className="text-xs font-medium text-[#16A34A]">Ventaja Plataforma Unificada</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Capacidad / Módulo</th>
                <th className="py-3 px-4 text-[#0C336B] bg-[#F0FDF4]">Optimum Talent</th>
                <th className="py-3 px-4">LinkedIn Recruiter</th>
                <th className="py-3 px-4">Computrabajo</th>
                <th className="py-3 px-4">Tecoloco</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
              {VALUE_PROPOSITION.comparativaCompetidores.map((row) => (
                <tr key={row.criterio} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-6 font-medium text-slate-900">{row.criterio}</td>
                  <td className="py-3.5 px-4 bg-[#F0FDF4]/60 font-semibold text-[#15803D]">
                    <span className="inline-flex items-start gap-1.5">
                      <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{row.optimum}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{row.linkedin}</td>
                  <td className="py-3.5 px-4 text-slate-600">{row.computrabajo}</td>
                  <td className="py-3.5 px-4 text-slate-600">{row.tecoloco}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Business Model & Customer Segments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0C336B] mb-4">
            <Briefcase className="w-4 h-4 text-[#16A34A]" />
            Modelo de Negocio SaaS Híbrido
          </div>
          <div className="divide-y divide-slate-100">
            {VALUE_PROPOSITION.modeloNegocio.map((item, idx) => (
              <div key={item.title} className={idx === 0 ? 'pb-4' : 'py-4 last:pb-0'}>
                <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0C336B] mb-4">
            <Users className="w-4 h-4 text-[#16A34A]" />
            Segmentos de Clientes Objetivo (ICP)
          </div>
          <div className="space-y-4">
            {VALUE_PROPOSITION.segmentosClientes.map((seg) => (
              <div key={seg.segmento} className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-display font-bold text-sm text-[#0C336B]">{seg.segmento}</h4>
                  <span className="font-mono text-xs text-slate-500">{seg.tamano}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  <strong className="text-slate-800">Dolor crítico:</strong> {seg.dolor}
                </p>
                <div className="text-xs text-slate-500 mt-1.5">Industrias: {seg.ejemplos}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Interactive Buyer Personas */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0C336B]">Buyer Personas Clave</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Selecciona un perfil para inspeccionar metas, puntos de dolor y disparadores de adopción
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {VALUE_PROPOSITION.buyerPersonas.map((p, idx) => (
              <button
                key={p.name}
                type="button"
                onClick={() => setSelectedPersonaIdx(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedPersonaIdx === idx
                    ? 'bg-white text-[#0C336B] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-4 flex items-center gap-4">
            <img
              src={persona.avatar}
              alt={persona.name}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0"
            />
            <div>
              <h4 className="font-display font-bold text-base text-[#0C336B]">{persona.name}</h4>
              <div className="text-xs font-medium text-[#16A34A] mt-0.5">{persona.role}</div>
              <div className="text-xs text-slate-500 mt-1">{persona.company}</div>
            </div>
          </div>
          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <div className="text-xs font-semibold text-[#0C336B] mb-1.5">Metas Principales</div>
              <p className="text-xs text-slate-600 leading-relaxed">{persona.metas}</p>
            </div>
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <div className="text-xs font-semibold text-[#0C336B] mb-1.5">Frustraciones Actuales</div>
              <p className="text-xs text-slate-600 leading-relaxed">{persona.frustraciones}</p>
            </div>
            <div className="p-4 rounded-lg bg-[#F0FDF4] border border-emerald-200">
              <div className="text-xs font-semibold text-[#15803D] mb-1.5">Disparador de Compra</div>
              <p className="text-xs text-slate-700 leading-relaxed">{persona.disparador}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
