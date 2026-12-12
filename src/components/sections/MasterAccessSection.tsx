import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  Loader2,
  MailCheck,
  Pencil,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  DemoNotificationEmailRecord,
  DemoRequestLead,
  ProvisionedAccount,
} from '../../types/optimum';

interface MasterAccessSectionProps {
  accounts: ProvisionedAccount[];
  demoLeads: DemoRequestLead[];
  masterEmail: string;
  onCreateAccount: (
    account: Omit<ProvisionedAccount, 'id' | 'createdAt' | 'createdBy' | 'status'>
  ) => void;
  onCreateCompanyDemo5Days: (payload: {
    fullName: string;
    organization: string;
    email: string;
    accessCode: string;
    city: string;
    country: string;
    planTier: 'Básico' | 'Profesional' | 'Enterprise';
  }) => Promise<{ account: ProvisionedAccount; emailRecord: DemoNotificationEmailRecord }>;
  onUpdateAccount: (accountId: string, updates: Partial<ProvisionedAccount>) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleAccountStatus: (accountId: string) => void;
  onConvertLeadToCompany: (lead: DemoRequestLead) => void;
  onConvertLeadToDemo5Days: (
    lead: DemoRequestLead
  ) => Promise<{ account: ProvisionedAccount; emailRecord: DemoNotificationEmailRecord }>;
  onExtendCompanyDemo5Days: (accountId: string) => string;
  onConvertDemoToFullPlan: (accountId: string) => void;
}

export const MasterAccessSection: React.FC<MasterAccessSectionProps> = ({
  accounts,
  demoLeads,
  masterEmail,
  onCreateAccount,
  onCreateCompanyDemo5Days,
  onUpdateAccount,
  onDeleteAccount,
  onToggleAccountStatus,
  onConvertLeadToCompany,
  onConvertLeadToDemo5Days,
  onExtendCompanyDemo5Days,
  onConvertDemoToFullPlan,
}) => {
  const [createMode, setCreateMode] = useState<'company' | 'demo-5d' | 'candidate'>('demo-5d');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [accessCode, setAccessCode] = useState(`DEMO5-${Math.floor(1000 + Math.random() * 9000)}`);
  const [city, setCity] = useState('San Pedro Sula');
  const [country, setCountry] = useState('Honduras');
  const [planTier, setPlanTier] = useState<'Básico' | 'Profesional' | 'Enterprise'>('Profesional');
  const [filterRole, setFilterRole] = useState<'all' | 'company' | 'demo-5d' | 'candidate'>('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [creatingDemo, setCreatingDemo] = useState(false);
  const [activatingLeadId, setActivatingLeadId] = useState<string | null>(null);
  const [expandedLeadEmailId, setExpandedLeadEmailId] = useState<string | null>(null);
  const [expandedAccEmailId, setExpandedAccEmailId] = useState<string | null>(null);

  // Edit modal state
  const [editingAccount, setEditingAccount] = useState<ProvisionedAccount | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editOrganization, setEditOrganization] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAccessCode, setEditAccessCode] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editCountry, setEditCountry] = useState('Honduras');
  const [editPlanTier, setEditPlanTier] = useState<'Básico' | 'Profesional' | 'Enterprise'>('Profesional');
  const [editStatus, setEditStatus] = useState<'Activo' | 'Suspendido'>('Activo');
  const [editError, setEditError] = useState<string | null>(null);

  // Inline delete confirmation state (no window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSelectCreateMode = (nextMode: 'company' | 'demo-5d' | 'candidate') => {
    setCreateMode(nextMode);
    setFormError(null);
    setAccessCode(
      nextMode === 'demo-5d'
        ? `DEMO5-${Math.floor(1000 + Math.random() * 9000)}`
        : `OT-${Math.floor(1000 + Math.random() * 9000)}`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!fullName.trim() || !email.includes('@') || !accessCode.trim()) return;
    if (accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
      setFormError('Ya existe un perfil registrado con ese correo electrónico.');
      return;
    }

    if (createMode === 'demo-5d') {
      setCreatingDemo(true);
      const { account, emailRecord } = await onCreateCompanyDemo5Days({
        fullName: fullName.trim(),
        organization: organization.trim() || fullName.trim(),
        email: email.trim(),
        accessCode: accessCode.trim(),
        city: city.trim() || 'San Pedro Sula',
        country,
        planTier,
      });
      setCreatingDemo(false);
      setExpandedAccEmailId(account.id);
      setFeedback(
        `Demostración de 5 días creada para ${account.organization} (vence ${account.demoExpiresAt}). Clave: ${account.accessCode}. Correo enviado a ${emailRecord.toEmail}.`
      );
    } else {
      onCreateAccount({
        role: createMode,
        fullName: fullName.trim(),
        organization:
          createMode === 'company'
            ? organization.trim() || fullName.trim()
            : 'Perfil Profesional Verificado',
        email: email.trim(),
        accessCode: accessCode.trim(),
        city: city.trim() || 'Tegucigalpa',
        country,
        planTier: createMode === 'company' ? planTier : undefined,
      });

      setFeedback(
        `Acceso creado para ${fullName.trim()} (${createMode === 'company' ? 'Empresa' : 'Candidato'}) · Clave: ${accessCode.trim()}`
      );
    }

    setFullName('');
    setOrganization('');
    setEmail('');
    setAccessCode(
      createMode === 'demo-5d'
        ? `DEMO5-${Math.floor(1000 + Math.random() * 9000)}`
        : `OT-${Math.floor(1000 + Math.random() * 9000)}`
    );
  };

  const openEditModal = (acc: ProvisionedAccount) => {
    setEditingAccount(acc);
    setEditFullName(acc.fullName);
    setEditOrganization(acc.organization);
    setEditEmail(acc.email);
    setEditAccessCode(acc.accessCode);
    setEditCity(acc.city);
    setEditCountry(acc.country);
    setEditPlanTier(acc.planTier || 'Profesional');
    setEditStatus(acc.status);
    setEditError(null);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;

    const cleanEmail = editEmail.trim().toLowerCase();
    if (!editFullName.trim() || !cleanEmail.includes('@') || !editAccessCode.trim()) {
      setEditError('Nombre, correo válido y clave de acceso son obligatorios.');
      return;
    }

    const emailTaken = accounts.some(
      (a) => a.id !== editingAccount.id && a.email.toLowerCase() === cleanEmail
    );
    if (emailTaken) {
      setEditError('Ese correo electrónico ya pertenece a otro perfil.');
      return;
    }

    onUpdateAccount(editingAccount.id, {
      fullName: editFullName.trim(),
      organization:
        editOrganization.trim() ||
        (editingAccount.role === 'candidate' ? 'Perfil Profesional Verificado' : editFullName.trim()),
      email: editEmail.trim(),
      accessCode: editAccessCode.trim(),
      city: editCity.trim() || 'Tegucigalpa',
      country: editCountry,
      status: editStatus,
      planTier: editingAccount.role === 'company' ? editPlanTier : undefined,
    });

    setFeedback(`Perfil actualizado correctamente: ${editFullName.trim()}`);
    setEditingAccount(null);
  };

  const handleConfirmDelete = (acc: ProvisionedAccount) => {
    onDeleteAccount(acc.id);
    setConfirmDeleteId(null);
    setFeedback(
      acc.role === 'company'
        ? `Perfil empresarial de ${acc.organization} (${acc.email}) eliminado permanentemente.`
        : `Perfil de ${acc.fullName} (${acc.email}) eliminado permanentemente.`
    );
  };

  const copyCredentials = (acc: ProvisionedAccount) => {
    navigator.clipboard?.writeText(`Correo: ${acc.email} | Clave: ${acc.accessCode}`);
    setFeedback(`Credenciales de ${acc.fullName} copiadas al portapapeles.`);
  };

  const companyCount = accounts.filter((a) => a.role === 'company' && a.status === 'Activo').length;
  const activeDemoCount = accounts.filter((a) => a.role === 'company' && a.isDemo && a.status === 'Activo').length;
  const candidateCount = accounts.filter((a) => a.role === 'candidate' && a.status === 'Activo').length;

  return (
    <div className="space-y-6">
      {/* Master Header Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-[#0F7E8E] shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-semibold text-[#0F7E8E]">
              Exclusivo Perfil Maestro · {masterEmail}
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B] mt-0.5">
              Gobierno Central de Accesos, Demos de 5 Días &amp; Perfiles
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Crea demostraciones de 5 días para clientes empresariales, gestiona solicitudes recibidas desde &quot;Solicitar Demostración&quot; y administra accesos de Empresas y Candidatos.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0 text-center font-mono">
          <div className="px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200">
            <div className="text-[11px] text-slate-500 font-sans">Empresas Activas</div>
            <div className="text-lg font-bold text-[#0C336B] tabular-nums">{companyCount}</div>
          </div>
          <div className="px-3.5 py-2 rounded-lg bg-amber-50/70 border border-amber-200">
            <div className="text-[11px] text-amber-800 font-sans">Demos 5 Días</div>
            <div className="text-lg font-bold text-[#D99B16] tabular-nums">{activeDemoCount}</div>
          </div>
          <div className="px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200">
            <div className="text-[11px] text-slate-500 font-sans">Candidatos Activos</div>
            <div className="text-lg font-bold text-[#0F7E8E] tabular-nums">{candidateCount}</div>
          </div>
          <div className="px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200">
            <div className="text-[11px] text-slate-500 font-sans">Solicitudes Demo</div>
            <div className="text-lg font-bold text-[#16A34A] tabular-nums">
              {demoLeads.filter((l) => l.status === 'Pendiente').length}
            </div>
          </div>
        </div>
      </section>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D] font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-700 hover:text-emerald-900"
            aria-label="Cerrar aviso"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Edit Modal for Candidate / General Profiles */}
      {editingAccount && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-[540px] w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <div className="text-xs font-semibold text-[#0F7E8E]">
                  {editingAccount.role === 'candidate'
                    ? 'Edición de Perfil de Candidato'
                    : 'Edición de Perfil Empresarial'}
                </div>
                <h3 className="font-display font-bold text-base text-[#0C336B]">
                  {editingAccount.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nombre Completo</label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {editingAccount.role === 'company' ? 'Empresa / Razón Social' : 'Especialidad / Perfil'}
                  </label>
                  <input
                    type="text"
                    value={editOrganization}
                    onChange={(e) => setEditOrganization(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Correo de Acceso</label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Clave de Acceso</label>
                  <input
                    type="text"
                    required
                    value={editAccessCode}
                    onChange={(e) => setEditAccessCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">País</label>
                  <select
                    value={editCountry}
                    onChange={(e) => setEditCountry(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option>Honduras</option>
                    <option>Guatemala</option>
                    <option>El Salvador</option>
                    <option>Costa Rica</option>
                    <option>Panamá</option>
                    <option>Nicaragua</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estado</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as 'Activo' | 'Suspendido')}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Activo">Activo</option>
                    <option value="Suspendido">Suspendido</option>
                  </select>
                </div>
              </div>

              {editingAccount.role === 'company' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Plan Contratado</label>
                  <select
                    value={editPlanTier}
                    onChange={(e) =>
                      setEditPlanTier(e.target.value as 'Básico' | 'Profesional' | 'Enterprise')
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Básico">Plan Básico</option>
                    <option value="Profesional">Plan Profesional</option>
                    <option value="Enterprise">Plan Enterprise</option>
                  </select>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0C336B] text-white font-semibold hover:bg-[#0F7E8E]"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create New General Profile / 5-Day Demo Form */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
            <UserPlus className="w-4 h-4 text-[#0F7E8E]" />
            <h3 className="font-display font-bold text-base text-[#0C336B]">
              Crear Perfil o Demo Empresarial (5 Días)
            </h3>
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">Tipo de Acceso a Generar</label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectCreateMode('demo-5d')}
                  className={`py-2 px-2 rounded-lg border font-semibold inline-flex items-center justify-center gap-1 text-[11px] ${
                    createMode === 'demo-5d'
                      ? 'bg-[#D99B16] text-white border-[#D99B16]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  Demo 5 Días
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCreateMode('company')}
                  className={`py-2 px-2 rounded-lg border font-semibold inline-flex items-center justify-center gap-1 text-[11px] ${
                    createMode === 'company'
                      ? 'bg-[#0C336B] text-white border-[#0C336B]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  Empresa
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCreateMode('candidate')}
                  className={`py-2 px-2 rounded-lg border font-semibold inline-flex items-center justify-center gap-1 text-[11px] ${
                    createMode === 'candidate'
                      ? 'bg-[#0F7E8E] text-white border-[#0F7E8E]'
                      : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  Candidato
                </button>
              </div>
              {createMode === 'demo-5d' && (
                <p className="mt-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                  Habilita un entorno completo de prueba para cliente empresarial con vigencia automática de <strong>5 días</strong> y envío de credenciales por correo electrónico.
                </p>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {createMode === 'candidate'
                  ? 'Nombre Completo del Candidato'
                  : 'Nombre del Responsable / Contacto'}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={createMode === 'candidate' ? 'Ej. Javier Morales' : 'Ej. Laura Aguilar'}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            {createMode !== 'candidate' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Razón Social / Empresa</label>
                  <input
                    type="text"
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Ej. Grupo Terra"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {createMode === 'demo-5d' ? 'Plan de Prueba' : 'Plan Contratado'}
                  </label>
                  <select
                    value={planTier}
                    onChange={(e) => setPlanTier(e.target.value as 'Básico' | 'Profesional' | 'Enterprise')}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Básico">Plan Básico</option>
                    <option value="Profesional">Plan Profesional</option>
                    <option value="Enterprise">Plan Enterprise</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Correo de Acceso</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@empresa.hn"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Clave Generada</label>
                <input
                  type="text"
                  required
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ciudad</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">País</label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option>Honduras</option>
                  <option>Guatemala</option>
                  <option>El Salvador</option>
                  <option>Costa Rica</option>
                  <option>Panamá</option>
                  <option>Nicaragua</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingDemo}
              className={`w-full py-2.5 px-4 rounded-lg text-white font-semibold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 ${
                createMode === 'demo-5d'
                  ? 'bg-[#D99B16] hover:bg-amber-600'
                  : 'bg-[#0C336B] hover:bg-[#0F7E8E]'
              }`}
            >
              {creatingDemo ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Activando Demo 5 Días y enviando correo...
                </>
              ) : createMode === 'demo-5d' ? (
                <>
                  <Clock className="w-4 h-4" />
                  Crear Demostración 5 Días y Enviar Correo
                </>
              ) : (
                'Autorizar y Crear Perfil'
              )}
            </button>
          </form>
        </section>

        {/* Provisioned Accounts Table & Landing Demo Leads */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#EAB021]" />
                <h3 className="font-display font-bold text-base text-[#0C336B]">
                  Perfiles Generales &amp; Demos 5 Días Activos
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {[
                  { id: 'all' as const, label: 'Todos' },
                  { id: 'demo-5d' as const, label: 'Demos 5 Días' },
                  { id: 'company' as const, label: 'Empresas' },
                  { id: 'candidate' as const, label: 'Candidatos' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterRole(f.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                      filterRole === f.id ? 'bg-white text-[#0C336B] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-4">Perfil &amp; Origen</th>
                    <th className="py-2.5 px-3">Tipo / Vigencia</th>
                    <th className="py-2.5 px-3">Credenciales</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 px-4 text-right">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {accounts
                    .filter((a) => a.role !== 'master')
                    .filter((a) => {
                      if (filterRole === 'all') return true;
                      if (filterRole === 'demo-5d') return a.role === 'company' && Boolean(a.isDemo);
                      return a.role === filterRole;
                    })
                    .map((acc) => {
                      const isConfirmingDelete = confirmDeleteId === acc.id;
                      const todayIso = new Date().toISOString().slice(0, 10);
                      const isDemoExpired = Boolean(
                        acc.isDemo && acc.demoExpiresAt && acc.demoExpiresAt < todayIso
                      );
                      const showDemoEmail = expandedAccEmailId === acc.id;

                      return (
                        <React.Fragment key={acc.id}>
                          <tr className="hover:bg-slate-50/70">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                {acc.role === 'company' && acc.logoUrl && (
                                  <div className="w-8 h-8 rounded-lg border border-slate-200 bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                                    <img
                                      src={acc.logoUrl}
                                      alt={`Logo ${acc.organization}`}
                                      className="w-full h-full object-contain"
                                    />
                                  </div>
                                )}
                                <div>
                                  <div className="font-semibold text-[#0C336B]">{acc.fullName}</div>
                                  <div className="text-slate-500">
                                    {acc.organization} · {acc.city}
                                  </div>
                                  <div className="text-[10px] text-slate-400 mt-0.5">
                                    Origen: {acc.createdBy}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-slate-700">
                              {acc.role === 'company' ? (
                                <div className="space-y-1">
                                  <div>Empresa ({acc.planTier || 'Pro'})</div>
                                  {acc.isDemo && acc.demoExpiresAt && (
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                        isDemoExpired
                                          ? 'bg-red-50 text-red-700 border-red-200'
                                          : 'bg-amber-50 text-amber-800 border-amber-200'
                                      }`}
                                    >
                                      <Clock className="w-3 h-3" />
                                      {isDemoExpired
                                        ? `Demo expirada (${acc.demoExpiresAt})`
                                        : `Demo 5d · Vence ${acc.demoExpiresAt}`}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                'Candidato'
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                              <div>{acc.email}</div>
                              <div className="text-[#0F7E8E] font-semibold">{acc.accessCode}</div>
                            </td>
                            <td className="py-3 px-3 font-semibold">
                              <span className={acc.status === 'Activo' ? 'text-[#16A34A]' : 'text-red-600'}>
                                {acc.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="text-[11px] font-semibold text-red-700 mr-0.5">
                                    {acc.role === 'company' ? '¿Eliminar empresa?' : '¿Eliminar perfil?'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmDelete(acc)}
                                    className="px-2 py-1 rounded text-[11px] font-semibold bg-red-600 text-white hover:bg-red-700"
                                  >
                                    Confirmar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded text-[11px] font-semibold border border-slate-300 text-slate-600 hover:bg-slate-100"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex flex-wrap items-center justify-end gap-1">
                                  {acc.isDemo && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const newExp = onExtendCompanyDemo5Days(acc.id);
                                          setFeedback(
                                            `Demo de ${acc.organization} extendida +5 días hasta ${newExp}.`
                                          );
                                        }}
                                        className="px-2 py-1 rounded text-[11px] font-semibold border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                      >
                                        +5 días
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onConvertDemoToFullPlan(acc.id);
                                          setFeedback(
                                            `${acc.organization} convertida de Demo 5 días a Plan Activo permanente.`
                                          );
                                        }}
                                        className="px-2 py-1 rounded text-[11px] font-semibold border border-emerald-300 bg-[#F0FDF4] text-[#15803D] hover:bg-emerald-100"
                                      >
                                        Activar Plan
                                      </button>
                                    </>
                                  )}
                                  {acc.demoEmailRecord && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedAccEmailId(showDemoEmail ? null : acc.id)
                                      }
                                      title="Ver correo enviado de Demo 5 días"
                                      className="p-1.5 rounded border border-teal-200 text-[#0F7E8E] hover:bg-teal-50 inline-flex"
                                    >
                                      <MailCheck className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => copyCredentials(acc)}
                                    title="Copiar credenciales"
                                    className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 inline-flex"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(acc)}
                                    title={`Editar perfil de ${acc.fullName}`}
                                    className="p-1.5 rounded border border-slate-200 text-[#0C336B] hover:bg-slate-100 inline-flex"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  {acc.role !== 'master' && (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(acc.id)}
                                      title={
                                        acc.role === 'company'
                                          ? `Eliminar perfil de empresa ${acc.organization}`
                                          : `Eliminar perfil de ${acc.fullName}`
                                      }
                                      aria-label={
                                        acc.role === 'company'
                                          ? `Eliminar empresa ${acc.organization}`
                                          : `Eliminar candidato ${acc.fullName}`
                                      }
                                      className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 inline-flex"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => onToggleAccountStatus(acc.id)}
                                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${
                                      acc.status === 'Activo'
                                        ? 'border-red-200 text-red-700 hover:bg-red-50'
                                        : 'border-emerald-200 text-[#16A34A] hover:bg-emerald-50'
                                    }`}
                                  >
                                    {acc.status === 'Activo' ? 'Suspender' : 'Activar'}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                          {showDemoEmail && acc.demoEmailRecord && (
                            <tr className="bg-amber-50/40">
                              <td colSpan={5} className="px-4 py-3 text-[11px] text-slate-700">
                                <div className="p-3 rounded-lg bg-white border border-amber-200 space-y-1">
                                  <div className="flex flex-wrap justify-between gap-2 font-semibold text-[#0C336B]">
                                    <span>
                                      Correo enviado a {acc.demoEmailRecord.toEmail}
                                      {acc.demoEmailRecord.ccEmail
                                        ? ` (CC: ${acc.demoEmailRecord.ccEmail})`
                                        : ''}
                                    </span>
                                    <span className="font-mono text-slate-400">
                                      {acc.demoEmailRecord.sentAt}
                                    </span>
                                  </div>
                                  <div>
                                    <strong>Asunto:</strong> {acc.demoEmailRecord.subject}
                                  </div>
                                  <div className="whitespace-pre-line text-slate-600 pt-1">
                                    {acc.demoEmailRecord.body}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Company Demo Requests from Landing "Solicitar Demostración" & Company Portal */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-display font-bold text-sm text-[#0C336B]">
                  Solicitudes de Demostración &amp; Alta de Empresas (Plataforma + Correo)
                </h3>
                <p className="text-xs text-slate-500">
                  Cada clic en &quot;Solicitar Demostración&quot; cae aquí y notifica al correo{' '}
                  <span className="font-mono text-[#0C336B]">{masterEmail}</span>; habilita su Demo de 5 días en 1 clic
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {demoLeads.length} solicitudes
              </span>
            </div>

            <div className="divide-y divide-slate-200 text-xs">
              {demoLeads.map((lead) => {
                const isActivating = activatingLeadId === lead.id;
                const showLeadEmail = expandedLeadEmailId === lead.id;
                return (
                  <div key={lead.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#0C336B]">
                            {lead.companyName} · {lead.country}
                          </span>
                          {lead.source && (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                              {lead.source}
                            </span>
                          )}
                          {lead.notificationEmail && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#16A34A]">
                              <MailCheck className="w-3 h-3" />
                              Correo enviado a {lead.notificationEmail.toEmail}
                            </span>
                          )}
                        </div>
                        <div className="text-slate-600 mt-0.5">
                          {lead.contactName} · {lead.email} · WA {lead.whatsapp}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          Interés: {lead.planInterest} · {lead.submittedAt}
                          {lead.demoExpiresAt ? ` · Demo vence: ${lead.demoExpiresAt}` : ''}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {lead.notificationEmail && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLeadEmailId(showLeadEmail ? null : lead.id)
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-[#0C336B] font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                          >
                            <MailCheck className="w-3.5 h-3.5 text-[#0F7E8E]" />
                            {showLeadEmail ? 'Ocultar Correo' : 'Ver Correo'}
                          </button>
                        )}

                        {lead.status === 'Perfil Creado' ? (
                          <span className="font-mono font-semibold text-[#16A34A]">
                            Plan Habilitado
                          </span>
                        ) : lead.status === 'Demo 5 Días Activa' ? (
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded bg-amber-50 border border-amber-200 font-mono font-semibold text-amber-800">
                              Demo 5d Activa
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onConvertLeadToCompany(lead);
                                setFeedback(`${lead.companyName} convertida a Plan Definitivo.`);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#16A34A] text-white font-semibold hover:bg-emerald-700"
                            >
                              Activar Plan
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isActivating}
                              onClick={async () => {
                                setActivatingLeadId(lead.id);
                                const { account, emailRecord } =
                                  await onConvertLeadToDemo5Days(lead);
                                setActivatingLeadId(null);
                                setExpandedAccEmailId(account.id);
                                setFeedback(
                                  `Demo de 5 días creada para ${lead.companyName} (vence ${account.demoExpiresAt}). Credenciales enviadas a ${emailRecord.toEmail}.`
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#D99B16] text-white font-semibold hover:bg-amber-600 transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                            >
                              {isActivating ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              Crear Demo 5 Días
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onConvertLeadToCompany(lead);
                                setFeedback(`Perfil definitivo creado para ${lead.companyName}.`);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#0F7E8E] text-white font-semibold hover:bg-[#0C336B] transition-colors"
                            >
                              Aprobar Plan
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {showLeadEmail && lead.notificationEmail && (
                      <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200 text-[11px] text-slate-600 space-y-1">
                        <div className="flex justify-between font-semibold text-[#0C336B]">
                          <span>
                            Para: {lead.notificationEmail.toEmail} (Ref: {lead.notificationEmail.ccEmail})
                          </span>
                          <span className="font-mono text-slate-400">
                            {lead.notificationEmail.sentAt}
                          </span>
                        </div>
                        <div>
                          <strong>Asunto:</strong> {lead.notificationEmail.subject}
                        </div>
                        <div className="whitespace-pre-line pt-1">
                          {lead.notificationEmail.body}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
