import React, { useMemo, useState } from 'react';
import { Calculator, Check, DollarSign } from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '../../data/optimumData';

export const FinancialModelSection: React.FC = () => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  // Interactive 3-Year Investor Projection Inputs
  const [year1Clients, setYear1Clients] = useState<number>(65);
  const [annualGrowthPct, setAnnualGrowthPct] = useState<number>(95);
  const [blendedArpuUsd, setBlendedArpuUsd] = useState<number>(520);
  const [grossMarginPct, setGrossMarginPct] = useState<number>(78);

  const projections = useMemo(() => {
    const y1Clients = year1Clients;
    const y2Clients = Math.round(y1Clients * (1 + annualGrowthPct / 100));
    const y3Clients = Math.round(y2Clients * (1 + (annualGrowthPct * 0.85) / 100));

    const calcYear = (year: number, clients: number, arpuMultiplier: number, opexBase: number) => {
      const mrr = Math.round(clients * blendedArpuUsd * arpuMultiplier);
      const arr = mrr * 12;
      const addonServices = Math.round(arr * 0.16);
      const totalRevenue = arr + addonServices;
      const grossProfit = Math.round(totalRevenue * (grossMarginPct / 100));
      const ebitda = grossProfit - opexBase;
      return { year, clients, mrr, arr, addonServices, totalRevenue, grossProfit, ebitda };
    };

    return [
      calcYear(1, y1Clients, 1.0, 290000),
      calcYear(2, y2Clients, 1.08, 490000),
      calcYear(3, y3Clients, 1.15, 820000),
    ];
  }, [year1Clients, annualGrowthPct, blendedArpuUsd, grossMarginPct]);

  return (
    <div className="space-y-8">
      {/* Revenue Streams & Subscription Tiers */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-[#16A34A]">
              09. Modelo Financiero & Estrategia de Precios
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B] mt-0.5">
              Planes de Suscripción B2B & Fuentes de Ingresos Recurrentes
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                billingCycle === 'monthly' ? 'bg-white text-[#0C336B] shadow-sm' : 'text-slate-600'
              }`}
            >
              Mensual
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                billingCycle === 'annual' ? 'bg-white text-[#0C336B] shadow-sm' : 'text-slate-600'
              }`}
            >
              Anual (Hasta 20% dto.)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const effectiveMonthly =
              billingCycle === 'annual'
                ? Math.round(plan.monthlyUsd * (1 - plan.annualDiscountPct / 100))
                : plan.monthlyUsd;
            const isPro = plan.id === 'profesional';

            return (
              <div
                key={plan.id}
                className={`rounded-xl p-6 border flex flex-col justify-between ${
                  isPro
                    ? 'bg-[#0C336B] text-white border-[#0C336B]'
                    : 'bg-[#F8FAFC] text-slate-900 border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-lg">{plan.name}</h3>
                    {isPro && (
                      <span className="text-[11px] font-mono text-[#22C55E] font-semibold">
                        Mayor Demanda CA
                      </span>
                    )}
                  </div>
                  <p className={`text-xs mt-1 ${isPro ? 'text-slate-300' : 'text-slate-600'}`}>
                    {plan.audience}
                  </p>

                  <div className="mt-5 pb-5 border-b border-slate-500/20 flex items-baseline gap-1.5">
                    <span className="font-display text-3xl font-bold tabular-nums">
                      ${effectiveMonthly.toLocaleString()}
                    </span>
                    <span className={`text-xs ${isPro ? 'text-slate-300' : 'text-slate-500'}`}>
                      USD / mes
                    </span>
                  </div>

                  <dl className="mt-4 space-y-2.5 text-xs">
                    <div>
                      <dt className={isPro ? 'text-slate-400' : 'text-slate-500'}>Vacantes Activas</dt>
                      <dd className="font-semibold">{plan.activeVacanciesLimit}</dd>
                    </div>
                    <div>
                      <dt className={isPro ? 'text-slate-400' : 'text-slate-500'}>Usuarios</dt>
                      <dd className="font-semibold">{plan.usersLimit}</dd>
                    </div>
                    <div>
                      <dt className={isPro ? 'text-slate-400' : 'text-slate-500'}>Evaluaciones</dt>
                      <dd className="font-semibold">{plan.assessmentsIncluded}</dd>
                    </div>
                    <div>
                      <dt className={isPro ? 'text-slate-400' : 'text-slate-500'}>IA & Academia</dt>
                      <dd className="font-semibold">{plan.aiQuota} · {plan.academySeats}</dd>
                    </div>
                  </dl>

                  <ul className="mt-4 pt-4 border-t border-slate-500/20 space-y-2 text-xs">
                    {plan.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#22C55E] shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`mt-5 pt-3 border-t border-slate-500/20 text-[11px] font-mono ${isPro ? 'text-slate-300' : 'text-slate-500'}`}>
                  {plan.sla}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 text-xs">
          {[
            { src: 'Suscripciones SaaS (84%)', desc: 'Ingresos recurrentes MRR/ARR por licencias Básico, Profesional y Enterprise.' },
            { src: 'Packs Evaluaciones Extra (7%)', desc: 'Créditos adicionales para convocatorias masivas y certificaciones técnicas.' },
            { src: 'Implementación & SSO (5%)', desc: 'Onboarding corporativo, migración histórica y conexión SAP/Workday.' },
            { src: 'Academia White-Label (4%)', desc: 'Licencias adicionales por colaborador activo en rutas internas.' },
          ].map((rev) => (
            <div key={rev.src} className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <div className="flex items-center gap-1.5 font-bold text-[#0C336B]">
                <DollarSign className="w-3.5 h-3.5 text-[#16A34A]" />
                {rev.src}
              </div>
              <p className="text-slate-600 mt-1 leading-relaxed">{rev.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive 3-Year Investor Financial Projection Simulator */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#16A34A]" />
            <div>
              <h3 className="font-display text-lg font-bold text-[#0C336B]">
                Proyección Financiera a 3 Años (Simulador Interactivo para Inversionistas)
              </h3>
              <p className="text-xs text-slate-500">
                Ajusta los supuestos operativos para modelar ARR, ingresos totales y EBITDA
              </p>
            </div>
          </div>
          <div className="font-mono text-xs text-slate-600">LTV / CAC Objetivo: 5.4x · Payback: 6.5 meses</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Clientes Año 1 (HN)</span>
              <span className="font-mono font-bold text-[#0C336B] tabular-nums">{year1Clients}</span>
            </div>
            <input
              type="range"
              min={30}
              max={120}
              step={5}
              value={year1Clients}
              onChange={(e) => setYear1Clients(Number(e.target.value))}
              className="w-full accent-[#0C336B]"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Crecimiento Anual</span>
              <span className="font-mono font-bold text-[#0C336B] tabular-nums">{annualGrowthPct}%</span>
            </div>
            <input
              type="range"
              min={40}
              max={150}
              step={5}
              value={annualGrowthPct}
              onChange={(e) => setAnnualGrowthPct(Number(e.target.value))}
              className="w-full accent-[#0C336B]"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">ARPU Combinado</span>
              <span className="font-mono font-bold text-[#0C336B] tabular-nums">${blendedArpuUsd}</span>
            </div>
            <input
              type="range"
              min={300}
              max={950}
              step={20}
              value={blendedArpuUsd}
              onChange={(e) => setBlendedArpuUsd(Number(e.target.value))}
              className="w-full accent-[#0C336B]"
            />
          </div>

          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Margen Bruto SaaS</span>
              <span className="font-mono font-bold text-[#16A34A] tabular-nums">{grossMarginPct}%</span>
            </div>
            <input
              type="range"
              min={68}
              max={86}
              step={1}
              value={grossMarginPct}
              onChange={(e) => setGrossMarginPct(Number(e.target.value))}
              className="w-full accent-[#16A34A]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Horizonte</th>
                <th className="py-3 px-4 text-right">Empresas Activas</th>
                <th className="py-3 px-4 text-right">MRR Cierre</th>
                <th className="py-3 px-4 text-right">ARR Suscripciones</th>
                <th className="py-3 px-4 text-right">Servicios & Add-ons</th>
                <th className="py-3 px-4 text-right">Ingresos Totales</th>
                <th className="py-3 px-5 text-right">EBITDA Estimado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs font-mono tabular-nums">
              {projections.map((p) => (
                <tr key={p.year} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 font-sans font-bold text-[#0C336B]">
                    Año {p.year} {p.year === 1 ? '(Honduras)' : p.year === 2 ? '(HN + GT + SV)' : '(Regional CA)'}
                  </td>
                  <td className="py-3.5 px-4 text-right text-slate-800">{p.clients}</td>
                  <td className="py-3.5 px-4 text-right text-slate-800">${p.mrr.toLocaleString()}</td>
                  <td className="py-3.5 px-4 text-right font-semibold text-[#0C336B]">${p.arr.toLocaleString()}</td>
                  <td className="py-3.5 px-4 text-right text-slate-600">${p.addonServices.toLocaleString()}</td>
                  <td className="py-3.5 px-4 text-right font-bold text-[#0C336B]">${p.totalRevenue.toLocaleString()}</td>
                  <td
                    className={`py-3.5 px-5 text-right font-bold ${
                      p.ebitda >= 0 ? 'text-[#16A34A]' : 'text-amber-700'
                    }`}
                  >
                    ${p.ebitda.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
