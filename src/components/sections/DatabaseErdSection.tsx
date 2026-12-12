import React, { useState } from 'react';
import { Database, KeyRound, Lock, ShieldAlert } from 'lucide-react';
import { DATABASE_TABLES } from '../../data/optimumData';

export const DatabaseErdSection: React.FC = () => {
  const [selectedTableName, setSelectedTableName] = useState<string>(DATABASE_TABLES[0].name);
  const selectedTable =
    DATABASE_TABLES.find((t) => t.name === selectedTableName) || DATABASE_TABLES[0];

  return (
    <div className="space-y-6">
      {/* ERD Relationship Overview */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-[#16A34A]">
              06. Modelo Entidad-Relación · Microsoft SQL Server 2022 / Azure SQL
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B] mt-0.5">
              Esquema Multi-Tenant Normalizado, Índices & Seguridad Bancaria
            </h2>
          </div>
          <div className="font-mono text-xs text-slate-600">
            {DATABASE_TABLES.length} entidades núcleo · TDE + Always Encrypted + RLS
          </div>
        </div>

        {/* Visual Entity Map + Inspector Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
            {DATABASE_TABLES.map((tbl) => {
              const active = tbl.name === selectedTable.name;
              return (
                <button
                  key={tbl.name}
                  type="button"
                  onClick={() => setSelectedTableName(tbl.name)}
                  className={`text-left p-3.5 rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#0C336B] text-white border-[#0C336B]'
                      : 'bg-[#F8FAFC] text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-xs">
                      {tbl.schema}.{tbl.name}
                    </span>
                    <span className={`font-mono text-[11px] ${active ? 'text-emerald-300' : 'text-slate-500'}`}>
                      {tbl.columns.length} cols
                    </span>
                  </div>
                  <div className={`text-xs mt-1 truncate ${active ? 'text-slate-300' : 'text-slate-600'}`}>
                    {tbl.description}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-200">
              <div>
                <div className="font-mono text-xs text-[#16A34A] font-semibold">
                  [{selectedTable.schema}].[{selectedTable.name}]
                </div>
                <p className="text-xs sm:text-sm text-slate-700 mt-1">{selectedTable.description}</p>
              </div>
              <Database className="w-5 h-5 text-[#0C336B] shrink-0" />
            </div>

            <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3">Columna</th>
                    <th className="py-2.5 px-3">Tipo SQL</th>
                    <th className="py-2.5 px-3">Clave</th>
                    <th className="py-2.5 px-3">Descripción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedTable.columns.map((col) => (
                    <tr key={col.name}>
                      <td className="py-2 px-3 font-mono font-semibold text-[#0C336B]">{col.name}</td>
                      <td className="py-2 px-3 font-mono text-slate-600">{col.type}</td>
                      <td className="py-2 px-3 font-mono font-bold text-[#16A34A]">
                        {col.key || (col.nullable ? 'NULL' : 'NOT NULL')}
                      </td>
                      <td className="py-2 px-3 text-slate-600">{col.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 bg-white border border-slate-200 rounded-lg">
                <div className="font-semibold text-[#0C336B] mb-1.5">Índices Optimizados</div>
                <ul className="space-y-1 font-mono text-[11px] text-slate-600">
                  {selectedTable.indexes.map((ix) => (
                    <li key={ix}>• {ix}</li>
                  ))}
                </ul>
              </div>
              <div className="p-3.5 bg-white border border-slate-200 rounded-lg">
                <div className="font-semibold text-[#0C336B] mb-1.5">Relaciones Cardinales</div>
                <ul className="space-y-1 text-slate-600">
                  {selectedTable.relations.map((rel) => (
                    <li key={rel}>• {rel}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-3.5 bg-[#0C336B] text-slate-100 rounded-lg text-xs flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Política de Seguridad Activa: </span>
                <span className="text-slate-300">{selectedTable.securityPolicy}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Security Controls */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm text-[#0C336B]">
            <KeyRound className="w-4 h-4 text-[#16A34A]" />
            Row-Level Security (RLS)
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Predicado SQL obligatorio <code className="font-mono">SESSION_CONTEXT('TenantId')</code> que impide fugas transversales entre empresas incluso ante errores de aplicación.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm text-[#0C336B]">
            <Lock className="w-4 h-4 text-[#16A34A]" />
            Cifrado en Reposo & Tránsito
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Transparent Data Encryption (AES-256) + Always Encrypted para identidad nacional, salarios y resultados clínicos/psicométricos con llaves en Azure Key Vault.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 font-display font-bold text-sm text-[#0C336B]">
            <ShieldAlert className="w-4 h-4 text-[#16A34A]" />
            Auditoría & Derecho al Olvido
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            SQL Temporal Tables para trazabilidad inmutable de cada cambio de etapa en ATS y anonimización automática tras vencimiento de consentimiento.
          </p>
        </div>
      </section>
    </div>
  );
};
