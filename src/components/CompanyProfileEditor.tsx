import React, { useRef, useState } from 'react';
import {
  Building2,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Save,
  Trash2,
} from 'lucide-react';
import { ProvisionedAccount } from '../types/optimum';

interface CompanyProfileEditorProps {
  companyAccount: ProvisionedAccount;
  onUpdateCompanyProfile: (updates: {
    fullName: string;
    organization: string;
    city: string;
    country: string;
    logoUrl?: string;
    newAccessCode?: string;
  }) => void;
}

function resizeLogoImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 320;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, 0.88));
      };
      img.onerror = () => reject(new Error('Archivo de imagen inválido'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo'));
    reader.readAsDataURL(file);
  });
}

export const CompanyProfileEditor: React.FC<CompanyProfileEditorProps> = ({
  companyAccount,
  onUpdateCompanyProfile,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [organization, setOrganization] = useState(companyAccount.organization);
  const [fullName, setFullName] = useState(companyAccount.fullName);
  const [city, setCity] = useState(companyAccount.city);
  const [country, setCountry] = useState(companyAccount.country);
  const [logoUrl, setLogoUrl] = useState<string | undefined>(companyAccount.logoUrl);

  // Password change fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const companyInitials = (organization || companyAccount.organization || 'EM')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Selecciona una imagen válida (PNG, JPG o WEBP) para el logo de la empresa.');
      return;
    }
    try {
      const optimized = await resizeLogoImage(file);
      setLogoUrl(optimized);
      setError(null);
      setSavedMsg('Logo cargado en vista previa. Presiona "Guardar Cambios del Perfil" para aplicarlo.');
    } catch {
      setError('No se pudo procesar la imagen del logo. Intenta con otro archivo PNG o JPG.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);

    if (!organization.trim() || !fullName.trim()) {
      setError('El nombre de la empresa y el responsable de RRHH son obligatorios.');
      return;
    }

    const wantsPasswordChange =
      currentPassword.trim().length > 0 ||
      newPassword.trim().length > 0 ||
      confirmPassword.trim().length > 0;

    if (wantsPasswordChange) {
      if (currentPassword.trim() !== companyAccount.accessCode) {
        setError('La contraseña actual de ingreso no coincide con tu clave vigente.');
        return;
      }
      if (newPassword.trim().length < 6) {
        setError('La nueva contraseña de ingreso debe tener al menos 6 caracteres.');
        return;
      }
      if (newPassword.trim() !== confirmPassword.trim()) {
        setError('La confirmación no coincide con la nueva contraseña.');
        return;
      }
    }

    onUpdateCompanyProfile({
      organization: organization.trim(),
      fullName: fullName.trim(),
      city: city.trim() || 'Tegucigalpa',
      country,
      logoUrl,
      newAccessCode: wantsPasswordChange ? newPassword.trim() : undefined,
    });

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSavedMsg(
      wantsPasswordChange
        ? 'Perfil empresarial, logo y nueva contraseña de ingreso actualizados correctamente.'
        : 'Perfil empresarial y logo actualizados correctamente.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`Logo ${organization}`}
                className="w-full h-full object-contain p-1"
              />
            ) : (
              <span className="font-display font-bold text-lg text-[#0C336B]">
                {companyInitials}
              </span>
            )}
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F7E8E]">
              <Building2 className="w-3.5 h-3.5" />
              Identidad Corporativa &amp; Seguridad de Acceso
            </div>
            <h2 className="font-display text-xl font-bold text-[#0C336B]">
              {organization || companyAccount.organization}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Actualiza el logo oficial de tu empresa (visible en vacantes y paneles) y administra tu contraseña de ingreso.
            </p>
          </div>
        </div>

        <div className="px-4 py-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs shrink-0">
          <div className="text-slate-500">Plan / Cuenta</div>
          <div className="font-bold text-[#0C336B]">
            {companyAccount.isDemo
              ? `Demo 5 Días (Vence ${companyAccount.demoExpiresAt})`
              : `Plan ${companyAccount.planTier || 'Profesional'}`}
          </div>
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {savedMsg && (
        <div className="p-4 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Company Logo Upload & Preview */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h3 className="font-display font-bold text-base text-[#0C336B]">
              Logo de la Empresa
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Se mostrará en tu portal corporativo y en las vacantes publicadas para candidatos.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-[#F8FAFC] border border-dashed border-slate-300 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-32 h-32 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center overflow-hidden p-2">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={`Logo de ${organization}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-slate-400">
                  <Building2 className="w-10 h-10 text-[#0F7E8E]" />
                  <span className="text-[11px] font-medium">Sin logo cargado</span>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoFileChange}
              className="hidden"
            />

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5 text-[#EAB021]" />
                {logoUrl ? 'Cambiar Imagen del Logo' : 'Subir Logo de Empresa'}
              </button>

              {logoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setLogoUrl(undefined);
                    setSavedMsg('Logo removido en vista previa. Guarda cambios para confirmar.');
                  }}
                  className="px-3 py-2 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Quitar
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              Formatos admitidos: PNG, JPG o WEBP. Optimizado automáticamente al tamaño corporativo.
            </p>
          </div>
        </section>

        {/* Right: Company Data & Password Change */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6 text-xs">
          <div className="space-y-4">
            <div className="pb-3 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-[#0C336B]">
                Información General de la Empresa
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nombre de la Empresa *
                </label>
                <input
                  type="text"
                  required
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Responsable de RRHH *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Correo de Acceso (Identificador)
                </label>
                <input
                  type="email"
                  disabled
                  value={companyAccount.email}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-slate-100 text-slate-500 font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">País</label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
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
            </div>
          </div>

          {/* Password Change Box */}
          <div className="p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#0F7E8E]" />
                <h4 className="font-display font-bold text-sm text-[#0C336B]">
                  Cambiar Contraseña de Ingreso
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F7E8E] hover:text-[#0C336B]"
              >
                {showPasswords ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    Ocultar contraseñas
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    Mostrar contraseñas
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Deja estos campos vacíos si solo deseas actualizar tu logo o datos generales. Para cambiar tu clave de acceso, completa los 3 campos.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Contraseña Actual
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Clave actual"
                    className="w-full pl-8 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nueva Contraseña (mín. 6)
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nueva clave"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Confirmar Nueva Contraseña
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repetir clave"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-[#0C336B] text-white text-sm font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4 text-[#EAB021]" />
              Guardar Cambios del Perfil
            </button>
          </div>
        </section>
      </form>
    </div>
  );
};
