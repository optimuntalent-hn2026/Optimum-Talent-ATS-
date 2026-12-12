import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import {
  CandidateCvData,
  EmploymentApplicationFormData,
  EmploymentHistoryEntryForm,
  JobPosting,
  ProvisionedAccount,
} from '../types/optimum';
import {
  buildDefaultEmploymentForm,
  downloadEmploymentApplicationPdf,
} from '../utils/employmentApplicationPdf';

interface EmploymentApplicationModalProps {
  job: JobPosting;
  currentAccount: ProvisionedAccount;
  candidateCv?: CandidateCvData;
  isSubmitting?: boolean;
  onCancel: () => void;
  onSubmit: (form: EmploymentApplicationFormData) => Promise<void> | void;
}

const TEAL_HEADER = 'bg-[#006B6B] text-white text-[11px] font-bold px-2.5 py-1.5 border border-slate-700';
const CELL_INPUT =
  'w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white focus:outline-none focus:bg-teal-50/40';
const CELL_WRAP = 'border border-slate-700 bg-white';

export const EmploymentApplicationModal: React.FC<EmploymentApplicationModalProps> = ({
  job,
  currentAccount,
  candidateCv,
  isSubmitting = false,
  onCancel,
  onSubmit,
}) => {
  const [form, setForm] = useState<EmploymentApplicationFormData>(() =>
    buildDefaultEmploymentForm(candidateCv, currentAccount)
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const updateHistory = (
    key: 'currentOrLastEmployment' | 'previousEmployment1' | 'previousEmployment2',
    field: keyof EmploymentHistoryEntryForm,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }));
  };

  const handleResetFromCv = () => {
    setForm(buildDefaultEmploymentForm(candidateCv, currentAccount));
    setValidationError(null);
  };

  const handleDownloadPreviewPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadEmploymentApplicationPdf(
        {
          ...form,
          completedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        },
        { jobTitle: job.title, companyName: job.companyName }
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const requiredChecks: Array<[string, string]> = [
      [form.fullName, 'Nombre completo'],
      [form.applicationDate, 'Fecha de solicitud'],
      [form.birthDate, 'Fecha de nacimiento'],
      [form.countryOfResidence, 'País de residencia'],
      [form.nationalId, 'DNI o documento de identificación nacional'],
      [form.homeAddress, 'Dirección domicilio actual'],
      [form.mobilePhone, 'Celular'],
      [form.academicLevel, 'Nivel académico'],
      [form.greatestAchievementAndImpact, 'Mayor logro e impacto en la organización'],
      [form.mainStrengths, 'Principales fortalezas'],
      [form.improvementOpportunities, 'Oportunidades de mejora'],
      [form.salaryExpectation, 'Pretensión salarial'],
      [form.availability, 'Disponibilidad'],
    ];

    const missing = requiredChecks
      .filter(([val]) => !val.trim())
      .map(([, label]) => label);

    if (missing.length > 0) {
      setValidationError(
        `Por favor completa los siguientes campos obligatorios de la Solicitud de Empleo: ${missing.join(', ')}.`
      );
      return;
    }

    const completedForm: EmploymentApplicationFormData = {
      ...form,
      documentCode: 'RHR-01',
      version: '01',
      completedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };

    await onSubmit(completedForm);
  };

  const renderEmploymentSection = (
    sectionTitle: string,
    key: 'currentOrLastEmployment' | 'previousEmployment1' | 'previousEmployment2',
    entry: EmploymentHistoryEntryForm
  ) => (
    <div className="border border-slate-700 overflow-hidden">
      <div className={TEAL_HEADER}>{sectionTitle}</div>
      <div className={CELL_WRAP}>
        <input
          type="text"
          value={entry.companyName}
          onChange={(e) => updateHistory(key, 'companyName', e.target.value)}
          placeholder="Nombre de la empresa u organización"
          className={CELL_INPUT}
        />
      </div>

      <div className={TEAL_HEADER}>Puesto desempeñado</div>
      <div className={CELL_WRAP}>
        <input
          type="text"
          value={entry.positionHeld}
          onChange={(e) => updateHistory(key, 'positionHeld', e.target.value)}
          placeholder="Cargo o puesto desempeñado"
          className={CELL_INPUT}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3">
        <div>
          <div className={TEAL_HEADER}>Fecha de inicio</div>
          <div className={CELL_WRAP}>
            <input
              type="text"
              value={entry.startDate}
              onChange={(e) => updateHistory(key, 'startDate', e.target.value)}
              placeholder="Ej. 2022-03-01"
              className={`${CELL_INPUT} font-mono tabular-nums`}
            />
          </div>
        </div>
        <div>
          <div className={TEAL_HEADER}>Fecha de finalización</div>
          <div className={CELL_WRAP}>
            <input
              type="text"
              value={entry.endDate}
              onChange={(e) => updateHistory(key, 'endDate', e.target.value)}
              placeholder="Ej. Actualidad o YYYY-MM-DD"
              className={`${CELL_INPUT} font-mono tabular-nums`}
            />
          </div>
        </div>
        <div>
          <div className={TEAL_HEADER}>Último Salario</div>
          <div className={CELL_WRAP}>
            <input
              type="text"
              value={entry.lastSalary}
              onChange={(e) => updateHistory(key, 'lastSalary', e.target.value)}
              placeholder="Ej. L 35,000 / USD 1,400"
              className={CELL_INPUT}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3">
        <div>
          <div className={TEAL_HEADER}>Motivo de salida</div>
          <div className={CELL_WRAP}>
            <input
              type="text"
              value={entry.exitReason}
              onChange={(e) => updateHistory(key, 'exitReason', e.target.value)}
              placeholder="Motivo de retiro o empleo actual"
              className={CELL_INPUT}
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <div className={TEAL_HEADER}>Beneficios adicionales</div>
          <div className={CELL_WRAP}>
            <input
              type="text"
              value={entry.additionalBenefits}
              onChange={(e) => updateHistory(key, 'additionalBenefits', e.target.value)}
              placeholder="Seguro médico, bonos, comisiones, viáticos, etc."
              className={CELL_INPUT}
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-[960px] w-full my-4 flex flex-col max-h-[92vh] overflow-hidden shadow-2xl">
        {/* Top Modal Action Bar */}
        <div className="px-5 py-4 border-b border-slate-200 bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0C336B] text-white flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-[#EAB021]" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#0F7E8E]">
                Documento Obligatorio de Postulación · Código: RHR-01 (Editable)
              </div>
              <h3 className="font-display font-bold text-base text-[#0C336B]">
                Solicitud de Empleo — {job.title} ({job.companyName})
              </h3>
              <p className="text-xs text-slate-600">
                Completa o actualiza todos los campos del documento RHR-01 para enviar tu postulación. Pre-cargamos tus datos disponibles del CV.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetFromCv}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-[#0C336B] hover:bg-slate-50 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#0F7E8E]" />
              Cargar desde CV
            </button>
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDownloadPreviewPdf}
              className="px-2.5 py-1.5 rounded-lg border border-[#0F7E8E] bg-white text-[11px] font-semibold text-[#0F7E8E] hover:bg-teal-50 inline-flex items-center gap-1 disabled:opacity-60"
            >
              {downloadingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              Descargar PDF
            </button>
            <a
              href="/assets/aistudio/RHR-01V1B1_Solicitud_de_empleo_31b0966c.pdf"
              download="RHR-01_Solicitud_de_empleo_Plantilla.pdf"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1"
            >
              Plantilla Base
            </a>
            <button
              type="button"
              onClick={onCancel}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
              aria-label="Cerrar solicitud de empleo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Editable RHR-01 Sheet */}
        <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {validationError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Institutional Header Block matching RHR-01 PDF */}
          <div className="border-2 border-slate-800 bg-white">
            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Logo */}
              <div className="md:col-span-2 border-b md:border-b-0 md:border-r border-slate-800 p-2 flex items-center justify-center bg-white">
                <img
                  src="/assets/aistudio/Logo_OT_2026_render_28ef03ec.png"
                  alt="Optimum Talent"
                  className="h-16 w-auto object-contain"
                />
              </div>

              {/* Center Title + Meta */}
              <div className="md:col-span-7 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col">
                <div className="border-b border-slate-800 py-2 px-3 text-center font-display font-bold text-base tracking-wide text-slate-900">
                  SOLICITUD DE EMPLEO
                </div>
                <div className="grid grid-cols-3 text-[11px] flex-1">
                  <div className="border-r border-slate-800 p-2 flex flex-col justify-between">
                    <span className="font-bold text-slate-800">Elaborado por:</span>
                    <span className="text-slate-700">Optimun Talent</span>
                  </div>
                  <div className="border-r border-slate-800 p-2 space-y-1">
                    <div className="flex justify-between gap-1">
                      <span className="font-bold text-slate-800">Elaborado el:</span>
                      <span className="font-mono text-slate-700">11/6/2025</span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="font-bold text-slate-800">Última actualización:</span>
                      <span className="font-mono text-slate-700">11/6/2025</span>
                    </div>
                  </div>
                  <div className="p-2 flex items-center justify-center font-bold text-slate-800">
                    Página 1 de 1
                  </div>
                </div>
              </div>

              {/* Right Code Block */}
              <div className="md:col-span-3 text-[11px] flex flex-col">
                <div className="border-b border-slate-800 px-2.5 py-1.5 font-bold text-slate-900">
                  CODIGO: RHR-01
                </div>
                <div className="border-b border-slate-800 px-2.5 py-1.5 text-slate-800">
                  Versión: 01
                </div>
                <div className="px-2.5 py-1.5 flex-1 flex flex-col justify-between">
                  <span className="font-bold text-slate-800">Responsable de Aprobación:</span>
                  <span className="text-slate-700">Gerente General</span>
                </div>
              </div>
            </div>
          </div>

          {/* Datos personales */}
          <div className="space-y-0">
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className={`md:col-span-4 ${TEAL_HEADER}`}>Datos personales</div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <div className={TEAL_HEADER}>Nombre completo *</div>
                <div className={CELL_WRAP}>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Nombre completo del candidato"
                    className={CELL_INPUT}
                  />
                </div>
              </div>
              <div className="lg:col-span-2">
                <div className={TEAL_HEADER}>Fecha de solicitud *</div>
                <div className={CELL_WRAP}>
                  <input
                    type="date"
                    required
                    value={form.applicationDate}
                    onChange={(e) => setForm({ ...form, applicationDate: e.target.value })}
                    className={`${CELL_INPUT} font-mono tabular-nums`}
                  />
                </div>
              </div>
              <div className="lg:col-span-2">
                <div className={TEAL_HEADER}>Fecha de nacimiento *</div>
                <div className={CELL_WRAP}>
                  <input
                    type="date"
                    required
                    value={form.birthDate}
                    onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                    className={`${CELL_INPUT} font-mono tabular-nums`}
                  />
                </div>
              </div>
              <div className="lg:col-span-2">
                <div className={TEAL_HEADER}>País de residencia *</div>
                <div className={CELL_WRAP}>
                  <input
                    type="text"
                    required
                    value={form.countryOfResidence}
                    onChange={(e) =>
                      setForm({ ...form, countryOfResidence: e.target.value })
                    }
                    placeholder="Honduras"
                    className={CELL_INPUT}
                  />
                </div>
              </div>
              <div className="lg:col-span-2">
                <div className={TEAL_HEADER}>DNI / Identificación *</div>
                <div className={CELL_WRAP}>
                  <input
                    type="text"
                    required
                    value={form.nationalId}
                    onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
                    placeholder="0801-1995-00123"
                    className={`${CELL_INPUT} font-mono tabular-nums`}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <div className={TEAL_HEADER}>Dirección domicilio actual *</div>
                <div className={CELL_WRAP}>
                  <input
                    type="text"
                    required
                    value={form.homeAddress}
                    onChange={(e) => setForm({ ...form, homeAddress: e.target.value })}
                    placeholder="Colonia, bloque, casa, ciudad"
                    className={CELL_INPUT}
                  />
                </div>
              </div>
              <div className="lg:col-span-2">
                <div className={TEAL_HEADER}>Celular *</div>
                <div className={CELL_WRAP}>
                  <input
                    type="text"
                    required
                    value={form.mobilePhone}
                    onChange={(e) => setForm({ ...form, mobilePhone: e.target.value })}
                    placeholder="+504 9999-0000"
                    className={`${CELL_INPUT} font-mono tabular-nums`}
                  />
                </div>
              </div>
              <div className="lg:col-span-2">
                <div className={TEAL_HEADER}>Teléfono fijo</div>
                <div className={CELL_WRAP}>
                  <input
                    type="text"
                    value={form.landlinePhone}
                    onChange={(e) => setForm({ ...form, landlinePhone: e.target.value })}
                    placeholder="Opcional"
                    className={`${CELL_INPUT} font-mono tabular-nums`}
                  />
                </div>
              </div>
              <div className="lg:col-span-4">
                <div className={TEAL_HEADER}>Nivel académico *</div>
                <div className={CELL_WRAP}>
                  <input
                    type="text"
                    required
                    value={form.academicLevel}
                    onChange={(e) => setForm({ ...form, academicLevel: e.target.value })}
                    placeholder="Ej. Estudios Universitarios — Ingeniería Industrial"
                    className={CELL_INPUT}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Información profesional */}
          <div className="grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-6">
              <div className={TEAL_HEADER}>Información profesional</div>
              <div className="grid grid-cols-12">
                <div className={`col-span-8 ${TEAL_HEADER}`}>
                  ¿Actualmente se encuentra laborando? *
                </div>
                <div className={`col-span-4 ${CELL_WRAP}`}>
                  <select
                    value={form.currentlyWorking}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        currentlyWorking: e.target.value as 'Sí' | 'No',
                      })
                    }
                    className={`${CELL_INPUT} font-semibold`}
                  >
                    <option value="Sí">Sí</option>
                    <option value="No">No</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Employment History Blocks matching the exact RHR-01 structure */}
          <div className="space-y-4">
            {renderEmploymentSection(
              'Empleo actual/Ultimo empleo',
              'currentOrLastEmployment',
              form.currentOrLastEmployment
            )}
            {renderEmploymentSection(
              'Empleo anterior (1)',
              'previousEmployment1',
              form.previousEmployment1
            )}
            {renderEmploymentSection(
              'Empleo anterior (2)',
              'previousEmployment2',
              form.previousEmployment2
            )}
          </div>

          {/* Open-Ended Questions & Conditions */}
          <div className="space-y-0 border border-slate-700 overflow-hidden">
            <div className={TEAL_HEADER}>
              Explique de manera breve ¿Cuál ha sido su mayor logro y cuál fue el impacto que generó dentro de la organización? *
            </div>
            <div className={CELL_WRAP}>
              <textarea
                rows={3}
                required
                value={form.greatestAchievementAndImpact}
                onChange={(e) =>
                  setForm({ ...form, greatestAchievementAndImpact: e.target.value })
                }
                placeholder="Describe tu logro más relevante y los resultados medibles que generaste..."
                className={CELL_INPUT}
              />
            </div>

            <div className={TEAL_HEADER}>Mencione sus principales fortalezas *</div>
            <div className={CELL_WRAP}>
              <textarea
                rows={2}
                required
                value={form.mainStrengths}
                onChange={(e) => setForm({ ...form, mainStrengths: e.target.value })}
                placeholder="Liderazgo, analítica de datos, orientación a resultados..."
                className={CELL_INPUT}
              />
            </div>

            <div className={TEAL_HEADER}>Identifique sus oportunidades de mejora *</div>
            <div className={CELL_WRAP}>
              <textarea
                rows={2}
                required
                value={form.improvementOpportunities}
                onChange={(e) =>
                  setForm({ ...form, improvementOpportunities: e.target.value })
                }
                placeholder="Aspectos técnicos o competencias que estás fortaleciendo actualmente..."
                className={CELL_INPUT}
              />
            </div>

            <div className={TEAL_HEADER}>
              ¿Está dispuesto a realizar una prueba técnica para medir sus conocimientos? *
            </div>
            <div className={CELL_WRAP}>
              <select
                value={form.willingToTakeTechnicalTest}
                onChange={(e) =>
                  setForm({
                    ...form,
                    willingToTakeTechnicalTest: e.target.value as 'Sí' | 'No',
                  })
                }
                className={`${CELL_INPUT} font-semibold max-w-xs`}
              >
                <option value="Sí">Sí, estoy dispuesto(a) a realizarla</option>
                <option value="No">No por el momento</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-0 max-w-xl border border-slate-700">
            <div>
              <div className={TEAL_HEADER}>¿Cuál es su pretensión salarial? *</div>
              <div className={CELL_WRAP}>
                <input
                  type="text"
                  required
                  value={form.salaryExpectation}
                  onChange={(e) =>
                    setForm({ ...form, salaryExpectation: e.target.value })
                  }
                  placeholder="Ej. L 45,000 / USD 1,800 mensuales"
                  className={CELL_INPUT}
                />
              </div>
            </div>
            <div>
              <div className={TEAL_HEADER}>¿Disponibilidad? *</div>
              <div className={CELL_WRAP}>
                <select
                  value={form.availability}
                  onChange={(e) => setForm({ ...form, availability: e.target.value })}
                  className={CELL_INPUT}
                >
                  <option value="Disponibilidad inmediata">Disponibilidad inmediata</option>
                  <option value="Preaviso de 15 días">Preaviso de 15 días</option>
                  <option value="Preaviso de 30 días">Preaviso de 30 días</option>
                  <option value="A convenir">A convenir</option>
                </select>
              </div>
            </div>
          </div>

          {/* Sticky Footer Actions inside Form */}
          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
              Al enviar, este documento RHR-01 quedará disponible en PDF para la empresa y Optimum Talent.
            </div>
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-2 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 text-[#EAB021]" />
                )}
                Enviar Solicitud de Empleo y Postularme
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
