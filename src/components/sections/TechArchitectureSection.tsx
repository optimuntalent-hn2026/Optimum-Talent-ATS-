import React, { useState } from 'react';
import { Cloud, Cpu, Database, Globe, Lock, MessageSquare, Server } from 'lucide-react';
import { ARCHITECTURE_LAYERS } from '../../data/optimumData';

const INTEGRATIONS = [
  {
    name: 'LinkedIn Recruiter & Profile Import',
    protocol: 'REST / OAuth 2.0 · RSC',
    purpose: 'Importación estructurada de perfil profesional y publicación sincronizada de vacantes.',
  },
  {
    name: 'Microsoft Outlook & Google Calendar',
    protocol: 'Microsoft Graph / Google API',
    purpose: 'Lectura de disponibilidad en tiempo real del panel entrevistador y bloqueo de agenda.',
  },
  {
    name: 'Microsoft Teams, Zoom & Google Meet',
    protocol: 'Webhooks + Meeting SDK',
    purpose: 'Generación automática de salas de videoentrevista con transcripción consentida para notas.',
  },
  {
    name: 'WhatsApp Business API (Meta Cloud)',
    protocol: 'Graph Webhooks · Plantillas HSM',
    purpose: 'Recordatorios de entrevistas, envío de enlaces de evaluación y chatbot Copilot Studio.',
  },
];

export const TechArchitectureSection: React.FC = () => {
  const [selectedLayerId, setSelectedLayerId] = useState<string>(ARCHITECTURE_LAYERS[0].id);
  const selectedLayer =
    ARCHITECTURE_LAYERS.find((l) => l.id === selectedLayerId) || ARCHITECTURE_LAYERS[0];

  return (
    <div className="space-y-6">
      {/* Architecture Header Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-[#16A34A]">
              03. Arquitectura Cloud-Native Empresarial
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B] mt-0.5">
              Stack Microsoft Azure · .NET 9 · Next.js · SQL Server · Azure OpenAI
            </h2>
          </div>
          <div className="text-xs font-mono text-slate-600">
            Región Primaria: Azure East US 2 · DR: South Central US
          </div>
        </div>

        {/* Interactive 5-Layer Stack Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
          <div className="lg:col-span-5 space-y-2.5">
            {ARCHITECTURE_LAYERS.map((layer, index) => {
              const active = layer.id === selectedLayer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#0C336B] text-white border-[#0C336B]'
                      : 'bg-[#F8FAFC] text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs opacity-75">Capa 0{index + 1}</span>
                    <span className={`text-[11px] font-mono ${active ? 'text-emerald-300' : 'text-slate-500'}`}>
                      {layer.azureService.split('/')[0]}
                    </span>
                  </div>
                  <div className="font-display font-bold text-sm mt-1">{layer.name}</div>
                  <div className={`text-xs mt-0.5 ${active ? 'text-slate-300' : 'text-slate-600'}`}>
                    {layer.technology}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#16A34A]">Especificación de Capa</div>
                  <h3 className="font-display text-lg font-bold text-[#0C336B] mt-0.5">
                    {selectedLayer.name}
                  </h3>
                </div>
                <Server className="w-5 h-5 text-[#0C336B] shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Tecnología Core</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedLayer.technology}</div>
                </div>
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Servicio Microsoft Azure</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedLayer.azureService}</div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1">Responsabilidad Arquitectónica</div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{selectedLayer.role}</p>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">Decisiones de Ingeniería</div>
                <ul className="space-y-2 text-xs text-slate-700">
                  {selectedLayer.specs.map((spec) => (
                    <li key={spec} className="flex items-start gap-2">
                      <span className="font-mono text-[#16A34A] font-bold">›</span>
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>Dependencias directas: {selectedLayer.connections.join(' · ')}</span>
              <span className="font-mono text-[#0C336B]">Zero-Trust mTLS</span>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Integrations Grid */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0C336B]">
              Ecosistema de Integraciones Externas & APIs
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Conectores nativos orquestados vía Azure API Management y Azure Service Bus
            </p>
          </div>
          <Globe className="w-5 h-5 text-[#16A34A]" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-5">
          {INTEGRATIONS.map((intg) => (
            <div key={intg.name} className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display font-bold text-sm text-[#0C336B]">{intg.name}</h4>
                <span className="font-mono text-[11px] text-slate-500">{intg.protocol}</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{intg.purpose}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <Cloud className="w-4 h-4 text-[#0C336B]" />
            <span>Multi-Tenant SaaS</span>
          </div>
          <div className="flex items-center gap-2 text-slate-700">
            <Lock className="w-4 h-4 text-[#16A34A]" />
            <span>Azure Key Vault + Entra ID</span>
          </div>
          <div className="flex items-center gap-2 text-slate-700">
            <Database className="w-4 h-4 text-[#0C336B]" />
            <span>SQL Always Encrypted</span>
          </div>
          <div className="flex items-center gap-2 text-slate-700">
            <MessageSquare className="w-4 h-4 text-[#16A34A]" />
            <span>Copilot Studio Omnicanal</span>
          </div>
        </div>
      </section>
    </div>
  );
};
