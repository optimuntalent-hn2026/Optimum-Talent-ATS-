import React from 'react';
import {
  Bell,
  BrainCircuit,
  Briefcase,
  BriefcaseBusiness,
  Building2,
  Database,
  FileCheck2,
  KeyRound,
  Layers,
  LayoutDashboard,
  LineChart,
  LogOut,
  Pencil,
  Route,
  ServerCog,
  UserCheck,
  UserSearch,
} from 'lucide-react';
import { ProfileRole, ProvisionedAccount, SectionId } from '../types/optimum';

interface SidebarNavProps {
  currentAccount: ProvisionedAccount;
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreadNotificationsCount?: number;
}

interface NavItemDef {
  id: SectionId;
  num: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  roles: ProfileRole[];
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'accesos', num: '00', label: 'Gobierno de Accesos', icon: KeyRound, roles: ['master'] },
  { id: 'vacantes', num: '01', label: 'Portal de Vacantes', icon: Briefcase, roles: ['master'] },
  { id: 'buscar-candidatos', num: '02', label: 'Buscar Candidatos', icon: UserSearch, roles: ['master'] },
  { id: 'ux-dashboards', num: '03', label: 'Optimum Talent ATS+', icon: LayoutDashboard, roles: ['master'] },
  { id: 'ux-dashboards', num: '01', label: 'Optimum Talent ATS+', icon: LayoutDashboard, roles: ['company'] },
  { id: 'vacantes', num: '02', label: 'Portal de Vacantes', icon: Briefcase, roles: ['company'] },
  { id: 'buscar-candidatos', num: '03', label: 'Buscar Candidatos', icon: UserSearch, roles: ['company'] },
  { id: 'ux-dashboards', num: '01', label: 'Mi Portal & Postulaciones', icon: LayoutDashboard, roles: ['candidate'] },
  { id: 'notificaciones', num: '02', label: 'Notificaciones', icon: Bell, roles: ['candidate'] },
  { id: 'vacantes', num: '03', label: 'Oportunidades Laborales', icon: Briefcase, roles: ['candidate'] },
  { id: 'modulos', num: '04', label: 'Evaluaciones & Talent Pool', icon: Layers, roles: ['master', 'company'] },
  { id: 'modulos', num: '04', label: 'Retos Cognitivos & Academia', icon: Layers, roles: ['candidate'] },
  { id: 'perfil-cv', num: '05', label: 'Mi Perfil & Currículum', icon: UserCheck, roles: ['candidate'] },
  { id: 'ia', num: '05', label: 'IA & Generación Puestos', icon: BrainCircuit, roles: ['master', 'company'] },
  { id: 'perfil-empresa', num: '06', label: 'Perfil & Logo Empresa', icon: Building2, roles: ['company'] },
  { id: 'propuesta', num: '05', label: 'Propuesta de Valor', icon: BriefcaseBusiness, roles: ['master'] },
  { id: 'arquitectura', num: '06', label: 'Arquitectura Cloud', icon: ServerCog, roles: ['master'] },
  { id: 'base-datos', num: '07', label: 'Base de Datos SQL', icon: Database, roles: ['master'] },
  { id: 'roadmap-kpis', num: '08', label: 'Roadmap & KPIs', icon: Route, roles: ['master'] },
  { id: 'financiero', num: '09', label: 'Modelo Financiero', icon: LineChart, roles: ['master'] },
  { id: 'entregables', num: '10', label: 'Entregables SaaS', icon: FileCheck2, roles: ['master'] },
];

const ROLE_SUBTITLE: Record<ProfileRole, string> = {
  master: 'Perfil Maestro (Empresa)',
  company: 'Perfil General · Empresa',
  candidate: 'Perfil General · Candidato',
};

export const SidebarNav: React.FC<SidebarNavProps> = ({
  currentAccount,
  activeSection,
  onSelectSection,
  onLogout,
  mobileOpen,
  onCloseMobile,
  unreadNotificationsCount = 0,
}) => {
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(currentAccount.role));

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[268px] bg-[#0C336B] text-slate-100 flex flex-col border-r border-[#174485] transition-transform duration-200 lg:translate-x-0 lg:static lg:shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-4 border-b border-[#174485] flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
            <img
              src="/assets/aistudio/Logo_OT_2026_render_28ef03ec.png"
              alt="Logo Corporativo Optimum Talent"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-white text-sm tracking-tight whitespace-nowrap truncate">
              Optimum Talent ATS+
            </div>
            <div className="text-[11px] text-[#EAB021] font-medium whitespace-nowrap truncate">
              {ROLE_SUBTITLE[currentAccount.role]}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navegación principal">
          <div className="px-3 pb-2 text-[11px] font-medium text-slate-300/80 tracking-wide">
            Módulos Autorizados
          </div>
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={`${item.id}-${item.label}`}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EAB021] ${
                  isActive
                    ? 'bg-[#0F7E8E] text-white'
                    : 'text-slate-200 hover:bg-[#123F7D] hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#EAB021]' : 'text-slate-300'}`} />
                <span className={`font-mono text-xs tabular-nums shrink-0 ${isActive ? 'text-white/90' : 'text-slate-400'}`}>
                  {item.num}
                </span>
                <span className="truncate flex-1">{item.label}</span>
                {item.id === 'notificaciones' && unreadNotificationsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#EAB021] text-[#0C336B] font-mono text-[10px] font-bold shrink-0">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#174485] bg-[#08244D] space-y-3">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {currentAccount.role === 'company' && (
                <div className="w-9 h-9 rounded-lg bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                  {currentAccount.logoUrl ? (
                    <img
                      src={currentAccount.logoUrl}
                      alt={currentAccount.organization}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Building2 className="w-4 h-4 text-[#0C336B]" />
                  )}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {currentAccount.fullName}
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {currentAccount.organization}
                </div>
              </div>
            </div>
            {currentAccount.role === 'company' && (
              <button
                type="button"
                onClick={() => {
                  onSelectSection('perfil-empresa');
                  onCloseMobile();
                }}
                title="Editar perfil, logo y contraseña"
                className="p-1.5 rounded-lg bg-[#123F7D] hover:bg-[#0F7E8E] text-[#EAB021] shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-2 px-3 rounded-lg bg-[#123F7D] hover:bg-[#174E99] text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar Sesión
          </button>
        </div>
      </aside>
    </>
  );
};
