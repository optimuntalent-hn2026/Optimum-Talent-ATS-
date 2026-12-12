import React from 'react';
import { Bell, CheckCircle2, Clock, Globe, LogOut, Menu, Printer } from 'lucide-react';
import { User } from 'firebase/auth';
import { ProvisionedAccount, SectionId } from '../types/optimum';

interface TopHeaderProps {
  currentAccount: ProvisionedAccount;
  activeSection: SectionId;
  onOpenMobile: () => void;
  onGoToLanding: () => void;
  onLogout: () => void;
  unreadNotificationsCount?: number;
  onOpenNotifications?: () => void;
  firebaseUser?: User | null;
  onConnectGoogleAuth?: () => void;
}

const SECTION_LABELS: Record<SectionId, { breadcrumb: string; title: string }> = {
  accesos: {
    breadcrumb: 'Perfil Maestro / Gobierno Central de Accesos',
    title: 'Creación y Control de Perfiles (Empresas & Candidatos)',
  },
  vacantes: {
    breadcrumb: 'Optimum Talent ATS+ / Portal de Vacantes',
    title: 'Oportunidades Laborales, Requisitos & Postulaciones',
  },
  notificaciones: {
    breadcrumb: 'Portal Candidato / Alertas Multicanal',
    title: 'Centro de Notificaciones, Postulaciones & Nuevas Plazas',
  },
  'buscar-candidatos': {
    breadcrumb: 'Portal Empresa / Directorio de Talento',
    title: 'Buscador Avanzado de Candidatos & Currículums',
  },
  'ux-dashboards': {
    breadcrumb: 'Optimum Talent ATS+ / Pipeline & Dashboards',
    title: 'Optimum Talent ATS+ · Attraction & Talent Management System',
  },
  modulos: {
    breadcrumb: 'Módulos / Evaluaciones Gamificadas, Talent Pool & Academia',
    title: 'Evaluaciones Gamificadas, Talent Pool & Academia Corporativa',
  },
  'perfil-cv': {
    breadcrumb: 'Portal Candidato / Pasaporte Profesional',
    title: 'Mi Perfil & Currículum Vitae Digital',
  },
  'perfil-empresa': {
    breadcrumb: 'Portal Empresa / Identidad & Seguridad',
    title: 'Perfil de la Empresa, Logo & Contraseña de Ingreso',
  },
  propuesta: {
    breadcrumb: 'Estrategia / Propuesta de Valor',
    title: 'Propuesta de Valor & Diferenciación Regional',
  },
  ia: {
    breadcrumb: 'IA Aplicada / Azure OpenAI & Neurociencia',
    title: 'Motor de Inteligencia Artificial & Predicción de Ajuste',
  },
  arquitectura: {
    breadcrumb: 'Ingeniería / Cloud Azure',
    title: 'Arquitectura Tecnológica Empresarial',
  },
  'base-datos': {
    breadcrumb: 'Datos / SQL Server',
    title: 'Modelo Entidad-Relación & Seguridad',
  },
  'roadmap-kpis': {
    breadcrumb: 'Ejecución / Plan & Métricas',
    title: 'Roadmap 3 Fases & Indicadores KPI',
  },
  financiero: {
    breadcrumb: 'Inversión / Unit Economics',
    title: 'Modelo Financiero & Proyección 3 Años',
  },
  entregables: {
    breadcrumb: 'Documentación / Specs',
    title: 'Entregables de Desarrollo e Inversionistas',
  },
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  currentAccount,
  activeSection,
  onOpenMobile,
  onGoToLanding,
  onLogout,
  unreadNotificationsCount = 0,
  onOpenNotifications,
  firebaseUser,
  onConnectGoogleAuth,
}) => {
  const current = SECTION_LABELS[activeSection];

  const remainingDemoDays = (() => {
    if (!currentAccount.isDemo || !currentAccount.demoExpiresAt) return null;
    const today = new Date(`${new Date().toISOString().slice(0, 10)}T12:00:00Z`);
    const exp = new Date(`${currentAccount.demoExpiresAt}T12:00:00Z`);
    return Math.max(0, Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
  })();

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="w-5 h-5" />
        </button>
        {currentAccount.role === 'company' && currentAccount.logoUrl && (
          <div className="w-9 h-9 rounded-lg border border-slate-200 bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={currentAccount.logoUrl}
              alt={currentAccount.organization}
              className="w-full h-full object-contain"
            />
          </div>
        )}
        <div className="min-w-0">
          <div className="text-xs text-[#0F7E8E] font-medium truncate">
            {current.breadcrumb} · {currentAccount.organization}
          </div>
          <h1 className="font-display font-bold text-[#0C336B] text-sm sm:text-base truncate">
            {current.title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0 no-print">
        {currentAccount.isDemo && currentAccount.demoExpiresAt && (
          <div className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold">
            <Clock className="w-3.5 h-3.5 text-[#D99B16]" />
            <span>
              Demo 5 Días · Vence {currentAccount.demoExpiresAt} ({remainingDemoDays}d restantes)
            </span>
          </div>
        )}
        {firebaseUser ? (
          <div
            title={`Sincronizado con Firestore (${firebaseUser.email || ''})`}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Firestore Activo</span>
          </div>
        ) : (
          onConnectGoogleAuth && (
            <button
              type="button"
              onClick={onConnectGoogleAuth}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-[#0C336B] text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Conectar Google
            </button>
          )
        )}
        {currentAccount.role === 'candidate' && onOpenNotifications && (
          <button
            type="button"
            onClick={onOpenNotifications}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'notificaciones'
                ? 'bg-[#0F7E8E] text-white border-[#0F7E8E]'
                : 'bg-[#F8FAFC] text-[#0C336B] border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Bell className="w-3.5 h-3.5 text-[#EAB021]" />
            <span>Notificaciones</span>
            {unreadNotificationsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#EAB021] text-[#0C336B] font-mono text-[10px] font-bold">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
        )}
        {currentAccount.role === 'master' && (
          <button
            type="button"
            onClick={() => window.print()}
            className="hidden md:inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir Dossier
          </button>
        )}
        <button
          type="button"
          onClick={onGoToLanding}
          className="hidden sm:inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#0C336B] bg-[#F8FAFC] border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          <Globe className="w-3.5 h-3.5" />
          Página Principal
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0C336B] rounded-lg hover:bg-[#0F7E8E] transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          Salir
        </button>
      </div>
    </header>
  );
};
