import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Camera,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  FileUp,
  GraduationCap,
  Loader2,
  Lock,
  Pencil,
  PhoneCall,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import {
  CandidateCvData,
  EducationLevel,
  EducationRecord,
  TechnicalSkillItem,
  WorkExperienceItem,
  WorkReferenceItem,
} from '../types/optimum';
import {
  calculateExperienceDuration,
  getExperienceFunctionsList,
  summarizeCvExperienceDurations,
} from '../utils/experienceDuration';

interface CandidateCvEditorProps {
  cvData: CandidateCvData;
  onSaveCv: (
    updated: CandidateCvData
  ) => void | Promise<{ notifiedEmail?: string } | void>;
  accountEmail?: string;
  onChangePassword?: (
    newPassword: string
  ) => Promise<{ notifiedEmail?: string; error?: string }>;
  defaultMode?: 'view' | 'edit';
}

const DEFAULT_EDUCATION_LEVELS: EducationLevel[] = [
  'Estudios Universitarios',
  'Bachiller',
  'Secundaria',
  'Primaria',
];

function ensureCompleteStructure(raw: CandidateCvData): CandidateCvData {
  const existingLevels = new Set(raw.education.map((e) => e.level));
  const mergedEducation: EducationRecord[] = [...raw.education];
  DEFAULT_EDUCATION_LEVELS.forEach((lvl) => {
    if (!existingLevels.has(lvl)) {
      mergedEducation.push({
        id: `EDU-${lvl}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        level: lvl,
        institution: '',
        startYear: '',
        endYear: '',
        isCurrentlyStudying: false,
        degreeTitle: '',
      });
    }
  });

  const skills: TechnicalSkillItem[] = [...raw.technicalSkills];
  while (skills.length < 5) {
    skills.push({
      id: `SK-DEF-${skills.length + 1}-${Date.now()}`,
      name: '',
      level: 'Intermedio',
    });
  }

  return {
    ...raw,
    general: {
      ...raw.general,
      availability: raw.general.availability || 'Disponibilidad inmediata',
    },
    education: mergedEducation,
    technicalSkills: skills,
  };
}

function resizePhotoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo seleccionado no es una imagen válida.'));
      img.onload = () => {
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo adjunto.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

export const CandidateCvEditor: React.FC<CandidateCvEditorProps> = ({
  cvData,
  onSaveCv,
  accountEmail,
  onChangePassword,
  defaultMode = 'edit',
}) => {
  const [mode, setMode] = useState<'view' | 'edit'>(defaultMode);
  const [draft, setDraft] = useState<CandidateCvData>(() => ensureCompleteStructure(cvData));
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [parsingCv, setParsingCv] = useState<boolean>(false);
  const [parseStatus, setParseStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [uploadedCvFileName, setUploadedCvFileName] = useState<string | null>(null);
  const [newFunctionByExpId, setNewFunctionByExpId] = useState<Record<string, string>>({});

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cvFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(ensureCompleteStructure(cvData));
  }, [cvData]);

  const updateGeneral = (field: keyof CandidateCvData['general'], value: string) => {
    setDraft((prev) => ({
      ...prev,
      general: { ...prev.general, [field]: value },
    }));
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setParseStatus({
        type: 'error',
        message: 'Por favor selecciona una fotografía válida en formato JPG, PNG o WebP.',
      });
      return;
    }
    try {
      const dataUrl = await resizePhotoToDataUrl(file);
      updateGeneral('photoUrl', dataUrl);
      setParseStatus(null);
    } catch (err) {
      setParseStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Error al procesar la fotografía.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleResumeFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    const validExt = lower.endsWith('.pdf') || lower.endsWith('.docx') || lower.endsWith('.doc');
    if (!validExt) {
      setParseStatus({
        type: 'error',
        message: 'Formato no válido. Adjunta tu currículum en archivo PDF (.pdf) o Word (.docx / .doc).',
      });
      e.target.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setParseStatus({
        type: 'error',
        message: 'El archivo supera el límite de 10 MB. Adjunta un PDF o Word más liviano.',
      });
      e.target.value = '';
      return;
    }

    setParsingCv(true);
    setParseStatus(null);
    setUploadedCvFileName(file.name);

    try {
      const base64Data = await fileToBase64(file);
      const response = await fetch('/api/cv/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          base64Data,
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.error || 'No se pudo analizar el currículum adjunto.');
      }

      const parsed = result.cv as {
        general?: Partial<CandidateCvData['general']>;
        experiences?: Array<Omit<WorkExperienceItem, 'id'>>;
        education?: Array<Omit<EducationRecord, 'id'>>;
        technicalSkills?: Array<Omit<TechnicalSkillItem, 'id'>>;
        references?: Array<Omit<WorkReferenceItem, 'id'>>;
      };

      const parsedEduList = Array.isArray(parsed.education) ? parsed.education : [];
      const mappedEducation: EducationRecord[] = DEFAULT_EDUCATION_LEVELS.map((lvl) => {
        const match = parsedEduList.find((item) => item.level === lvl);
        return {
          id: `EDU-${lvl}-${Date.now()}`,
          level: lvl,
          institution: match?.institution || '',
          startYear: match?.startYear || '',
          endYear: match?.isCurrentlyStudying ? '' : match?.endYear || '',
          isCurrentlyStudying: Boolean(match?.isCurrentlyStudying),
          degreeTitle: match?.degreeTitle || '',
        };
      });

      // Include any additional university records if the CV had multiple degrees
      const extraUniv = parsedEduList
        .filter((item) => item.level === 'Estudios Universitarios')
        .slice(1)
        .map((item, idx) => ({
          id: `EDU-EXTRA-${Date.now()}-${idx}`,
          level: 'Estudios Universitarios' as EducationLevel,
          institution: item.institution || '',
          startYear: item.startYear || '',
          endYear: item.isCurrentlyStudying ? '' : item.endYear || '',
          isCurrentlyStudying: Boolean(item.isCurrentlyStudying),
          degreeTitle: item.degreeTitle || '',
        }));

      const parsedExp: WorkExperienceItem[] =
        Array.isArray(parsed.experiences) && parsed.experiences.length > 0
          ? parsed.experiences.map((exp, idx) => {
              const parsedFns = getExperienceFunctionsList({
                responsibilities: exp.responsibilities || '',
              });
              return {
                id: `EXP-AI-${Date.now()}-${idx}`,
                company: exp.company || '',
                position: exp.position || '',
                startDate: exp.startDate || '',
                endDate: exp.isCurrent ? '' : exp.endDate || '',
                isCurrent: Boolean(exp.isCurrent),
                responsibilities: parsedFns.join('\n'),
                mainFunctions: parsedFns,
                exitReason: exp.isCurrent ? '' : exp.exitReason || '',
                lastSalary: exp.lastSalary || '',
              };
            })
          : draft.experiences;

      const parsedSkills: TechnicalSkillItem[] = Array.isArray(parsed.technicalSkills)
        ? parsed.technicalSkills
            .filter((s) => s.name && s.name.trim())
            .map((s, idx) => ({
              id: `SK-AI-${Date.now()}-${idx}`,
              name: s.name.trim(),
              level:
                s.level === 'Básico' ||
                s.level === 'Intermedio' ||
                s.level === 'Avanzado' ||
                s.level === 'Experto'
                  ? s.level
                  : 'Intermedio',
            }))
        : [];

      const parsedRefs: WorkReferenceItem[] =
        Array.isArray(parsed.references) && parsed.references.length > 0
          ? parsed.references.map((ref, idx) => ({
              id: `REF-AI-${Date.now()}-${idx}`,
              supervisorName: ref.supervisorName || '',
              company: ref.company || '',
              phone: ref.phone || '',
            }))
          : draft.references;

      setDraft((prev) =>
        ensureCompleteStructure({
          general: {
            fullName: parsed.general?.fullName?.trim() || prev.general.fullName,
            nationalId: parsed.general?.nationalId?.trim() || prev.general.nationalId,
            birthDate: parsed.general?.birthDate?.trim() || prev.general.birthDate,
            city: parsed.general?.city?.trim() || prev.general.city,
            email: parsed.general?.email?.trim() || prev.general.email,
            phone: parsed.general?.phone?.trim() || prev.general.phone,
            availability: prev.general.availability || 'Disponibilidad inmediata',
            photoUrl: prev.general.photoUrl,
          },
          experiences: parsedExp,
          education: [...extraUniv, ...mappedEducation],
          technicalSkills: parsedSkills.length > 0 ? parsedSkills : prev.technicalSkills,
          references: parsedRefs,
          updatedAt: new Date().toISOString().slice(0, 10),
        })
      );

      setParseStatus({
        type: 'success',
        message: `Datos completados automáticamente desde "${file.name}": ${parsedExp.length} experiencia(s), ${parsedEduList.length} estudio(s) y ${parsedSkills.length} conocimiento(s) técnico(s). Revisa y haz clic en "Guardar Perfil y Currículum Vitae".`,
      });
    } catch (err) {
      setParseStatus({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No fue posible extraer los datos del archivo adjunto.',
      });
    } finally {
      setParsingCv(false);
      e.target.value = '';
    }
  };

  // Work experience handlers
  const addExperience = () => {
    const newExp: WorkExperienceItem = {
      id: `EXP-${Date.now()}`,
      company: '',
      position: '',
      startDate: '',
      endDate: '',
      isCurrent: false,
      responsibilities: '',
      mainFunctions: [],
      exitReason: '',
      lastSalary: '',
    };
    setDraft((prev) => ({
      ...prev,
      experiences: [...prev.experiences, newExp],
    }));
  };

  const updateExperience = (
    id: string,
    field: keyof WorkExperienceItem,
    value: string | boolean
  ) => {
    setDraft((prev) => ({
      ...prev,
      experiences: prev.experiences.map((exp) => {
        if (exp.id !== id) return exp;
        if (field === 'isCurrent' && value === true) {
          return { ...exp, isCurrent: true, endDate: '', exitReason: '' };
        }
        return { ...exp, [field]: value };
      }),
    }));
  };

  const handleAddExperienceFunction = (expId: string) => {
    const trimmed = (newFunctionByExpId[expId] || '').trim();
    if (!trimmed) return;
    setDraft((prev) => ({
      ...prev,
      experiences: prev.experiences.map((exp) => {
        if (exp.id !== expId) return exp;
        const currentList = getExperienceFunctionsList(exp);
        const nextList = [...currentList, trimmed];
        return {
          ...exp,
          mainFunctions: nextList,
          responsibilities: nextList.join('\n'),
        };
      }),
    }));
    setNewFunctionByExpId((prev) => ({ ...prev, [expId]: '' }));
  };

  const handleUpdateExperienceFunction = (expId: string, fnIdx: number, value: string) => {
    setDraft((prev) => ({
      ...prev,
      experiences: prev.experiences.map((exp) => {
        if (exp.id !== expId) return exp;
        const currentList = getExperienceFunctionsList(exp);
        const nextList = currentList.map((item, i) => (i === fnIdx ? value : item));
        return {
          ...exp,
          mainFunctions: nextList,
          responsibilities: nextList.map((f) => f.trim()).filter(Boolean).join('\n'),
        };
      }),
    }));
  };

  const handleRemoveExperienceFunction = (expId: string, fnIdx: number) => {
    setDraft((prev) => ({
      ...prev,
      experiences: prev.experiences.map((exp) => {
        if (exp.id !== expId) return exp;
        const currentList = getExperienceFunctionsList(exp);
        const nextList = currentList.filter((_, i) => i !== fnIdx);
        return {
          ...exp,
          mainFunctions: nextList,
          responsibilities: nextList.map((f) => f.trim()).filter(Boolean).join('\n'),
        };
      }),
    }));
  };

  const removeExperience = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      experiences: prev.experiences.filter((exp) => exp.id !== id),
    }));
  };

  // Education handlers
  const updateEducation = (
    id: string,
    field: keyof EducationRecord,
    value: string | boolean
  ) => {
    setDraft((prev) => ({
      ...prev,
      education: prev.education.map((edu) => {
        if (edu.id !== id) return edu;
        if (field === 'isCurrentlyStudying' && value === true) {
          return { ...edu, isCurrentlyStudying: true, endYear: '' };
        }
        return { ...edu, [field]: value };
      }),
    }));
  };

  const addExtraUniversityStudy = () => {
    const extra: EducationRecord = {
      id: `EDU-EXTRA-${Date.now()}`,
      level: 'Estudios Universitarios',
      institution: '',
      startYear: '',
      endYear: '',
      isCurrentlyStudying: false,
      degreeTitle: '',
    };
    setDraft((prev) => ({
      ...prev,
      education: [extra, ...prev.education],
    }));
  };

  // Technical skills handlers (5 default, unlimited additional)
  const updateSkill = (
    id: string,
    field: keyof TechnicalSkillItem,
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      technicalSkills: prev.technicalSkills.map((sk) =>
        sk.id === id ? { ...sk, [field]: value } : sk
      ),
    }));
  };

  const addTechnicalSkill = () => {
    const nextIdx = draft.technicalSkills.length + 1;
    setDraft((prev) => ({
      ...prev,
      technicalSkills: [
        ...prev.technicalSkills,
        { id: `SK-${Date.now()}-${nextIdx}`, name: '', level: 'Intermedio' },
      ],
    }));
  };

  const removeTechnicalSkill = (id: string) => {
    if (draft.technicalSkills.length <= 5) return;
    setDraft((prev) => ({
      ...prev,
      technicalSkills: prev.technicalSkills.filter((sk) => sk.id !== id),
    }));
  };

  // Work references handlers
  const addReference = () => {
    const newRef: WorkReferenceItem = {
      id: `REF-${Date.now()}`,
      supervisorName: '',
      company: '',
      phone: '',
    };
    setDraft((prev) => ({
      ...prev,
      references: [...prev.references, newRef],
    }));
  };

  const updateReference = (
    id: string,
    field: keyof WorkReferenceItem,
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      references: prev.references.map((r) =>
        r.id === id ? { ...r, [field]: value } : r
      ),
    }));
  };

  const removeReference = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      references: prev.references.filter((r) => r.id !== id),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const syncedExperiences = draft.experiences.map((exp) => {
      const pendingFn = (newFunctionByExpId[exp.id] || '').trim();
      const baseList = getExperienceFunctionsList(exp);
      const finalList = pendingFn ? [...baseList, pendingFn] : baseList;
      return {
        ...exp,
        mainFunctions: finalList,
        responsibilities: finalList.join('\n'),
      };
    });
    const updatedPayload: CandidateCvData = {
      ...draft,
      experiences: syncedExperiences,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setDraft(updatedPayload);
    setNewFunctionByExpId({});
    const result = await onSaveCv(updatedPayload);
    const notifiedEmail =
      (result && typeof result === 'object' && result.notifiedEmail) ||
      updatedPayload.general.email ||
      accountEmail;
    setSavedBanner(
      notifiedEmail
        ? `Tu perfil y Currículum Vitae han sido guardados. Se envió correo electrónico de confirmación a ${notifiedEmail}.`
        : 'Tu perfil y Currículum Vitae han sido guardados y sincronizados correctamente.'
    );
    setMode('view');
    setTimeout(() => setSavedBanner(null), 6500);
  };

  const handlePasswordUpdate = async () => {
    if (!onChangePassword) return;
    setPasswordStatus(null);
    if (newPassword.trim().length < 6) {
      setPasswordStatus({
        type: 'error',
        message: 'La nueva contraseña debe tener al menos 6 caracteres.',
      });
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      setPasswordStatus({
        type: 'error',
        message: 'Las contraseñas ingresadas no coinciden.',
      });
      return;
    }
    setUpdatingPassword(true);
    try {
      const res = await onChangePassword(newPassword.trim());
      if (res.error) {
        setPasswordStatus({ type: 'error', message: res.error });
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({
        type: 'success',
        message: res.notifiedEmail
          ? `Contraseña actualizada. Se envió correo de confirmación a ${res.notifiedEmail}.`
          : 'Contraseña actualizada correctamente.',
      });
    } finally {
      setUpdatingPassword(false);
    }
  };

  const nonEmptySkills = draft.technicalSkills.filter((s) => s.name.trim() !== '');
  const experienceSummary = summarizeCvExperienceDurations(draft.experiences);

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <div className="text-xs font-semibold text-[#0F7E8E]">
            Pasaporte Profesional &amp; Hoja de Vida Digital
          </div>
          <h3 className="font-display text-lg font-bold text-[#0C336B]">
            Mi Perfil y Currículum Vitae
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Última actualización: <span className="font-mono">{draft.updatedAt}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors ${
                mode === 'edit' ? 'bg-[#0C336B] text-white' : 'text-slate-600 hover:text-[#0C336B]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar Perfil / CV
            </button>
            <button
              type="button"
              onClick={() => setMode('view')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors ${
                mode === 'view' ? 'bg-[#0F7E8E] text-white' : 'text-slate-600 hover:text-[#0C336B]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Vista Previa CV
            </button>
          </div>
          {mode === 'view' && (
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-[#0C336B] hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir CV
            </button>
          )}
        </div>
      </div>

      {savedBanner && (
        <div className="p-4 rounded-xl bg-[#F0FDF4] border border-emerald-200 text-xs text-[#15803D] font-medium flex items-center gap-2 no-print">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* EDIT MODE */}
      {mode === 'edit' ? (
        <>
        <form onSubmit={handleSave} className="space-y-6">
          {/* AUTOCOMPLETE FROM PDF OR WORD */}
          <section className="bg-[#0C336B] text-white rounded-xl p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EAB021]">
                  <Sparkles className="w-4 h-4" />
                  Autocompletado Inteligente de Hoja de Vida
                </div>
                <h4 className="font-display font-bold text-base sm:text-lg text-white">
                  Adjunta tu Currículum en PDF o Word para llenar tu perfil automáticamente
                </h4>
                <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                  Sube tu archivo <strong className="text-white">.pdf</strong>,{' '}
                  <strong className="text-white">.docx</strong> o{' '}
                  <strong className="text-white">.doc</strong> y extraeremos automáticamente tus datos
                  generales, experiencia laboral, formación académica, conocimientos técnicos y referencias.
                </p>
              </div>

              <div className="shrink-0">
                <input
                  ref={cvFileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleResumeFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={parsingCv}
                  onClick={() => cvFileInputRef.current?.click()}
                  className="px-5 py-3 rounded-lg bg-[#EAB021] text-[#0C336B] text-xs font-bold hover:bg-amber-400 transition-colors inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {parsingCv ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analizando {uploadedCvFileName || 'CV'}...
                    </>
                  ) : (
                    <>
                      <FileUp className="w-4 h-4" />
                      Adjuntar Currículum (PDF / Word)
                    </>
                  )}
                </button>
              </div>
            </div>

            {parseStatus && (
              <div
                className={`p-3.5 rounded-lg text-xs flex items-start gap-2 ${
                  parseStatus.type === 'success'
                    ? 'bg-[#0F7E8E] text-white border border-teal-400/40'
                    : 'bg-red-950/70 text-red-100 border border-red-400/50'
                }`}
              >
                {parseStatus.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#EAB021] shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
                )}
                <span>{parseStatus.message}</span>
              </div>
            )}
          </section>

          {/* 1. DATOS GENERALES + FOTOGRAFÍA */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
              <User className="w-4 h-4 text-[#0F7E8E]" />
              <h4 className="font-display font-bold text-base text-[#0C336B]">
                1. Datos Generales &amp; Fotografía de Perfil
              </h4>
            </div>

            {/* Profile Photo Upload Row */}
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-20 h-20 rounded-xl bg-white border border-slate-300 overflow-hidden flex items-center justify-center shrink-0">
                {draft.general.photoUrl ? (
                  <img
                    src={draft.general.photoUrl}
                    alt="Fotografía de perfil"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-7 h-7 text-slate-400" />
                )}
              </div>

              <div className="flex-1 space-y-1.5 text-xs">
                <div className="font-bold text-[#0C336B]">Fotografía Profesional del Candidato</div>
                <p className="text-slate-600">
                  Agrega una foto reciente (JPG, PNG o WebP). Aparecerá en tu pasaporte digital y en la vista previa de tu currículum.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0C336B] text-white font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#EAB021]" />
                    {draft.general.photoUrl ? 'Cambiar Fotografía' : 'Agregar Fotografía'}
                  </button>
                  {draft.general.photoUrl && (
                    <button
                      type="button"
                      onClick={() => updateGeneral('photoUrl', '')}
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 font-semibold hover:bg-red-50"
                    >
                      Quitar Foto
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  value={draft.general.fullName}
                  onChange={(e) => updateGeneral('fullName', e.target.value)}
                  placeholder="Ej. Carlos Roberto Méndez"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  DNI / Documento de Identidad Nacional *
                </label>
                <input
                  type="text"
                  required
                  value={draft.general.nationalId}
                  onChange={(e) => updateGeneral('nationalId', e.target.value)}
                  placeholder="Ej. 0801-1994-12345"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Fecha de Nacimiento *
                </label>
                <input
                  type="date"
                  required
                  value={draft.general.birthDate}
                  onChange={(e) => updateGeneral('birthDate', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Ciudad donde Reside *
                </label>
                <input
                  type="text"
                  required
                  value={draft.general.city}
                  onChange={(e) => updateGeneral('city', e.target.value)}
                  placeholder="Ej. Tegucigalpa / San Pedro Sula"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Correo Electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={draft.general.email}
                  onChange={(e) => updateGeneral('email', e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Número de Celular *
                </label>
                <input
                  type="tel"
                  required
                  value={draft.general.phone}
                  onChange={(e) => updateGeneral('phone', e.target.value)}
                  placeholder="Ej. +504 9988-7766"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>

              <div className="md:col-span-3 pt-1">
                <label className="block font-semibold text-slate-700 mb-1">
                  Disponibilidad Laboral *
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                  <select
                    required
                    value={draft.general.availability || 'Disponibilidad inmediata'}
                    onChange={(e) => updateGeneral('availability', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F7E8E]"
                  >
                    <option value="Disponibilidad inmediata">Disponibilidad inmediata</option>
                    <option value="Preaviso de 15 días">Preaviso de 15 días</option>
                    <option value="Preaviso de 30 días">Preaviso de 30 días</option>
                    <option value="Disponibilidad por proyecto / Medio tiempo">
                      Disponibilidad por proyecto / Medio tiempo
                    </option>
                    <option value="Solo modalidad remota">Solo modalidad remota</option>
                    <option value="No disponible por el momento">No disponible por el momento</option>
                  </select>
                  <p className="text-[11px] text-slate-500">
                    Tu disponibilidad se mostrará en tu pasaporte digital, en la vista previa de tu CV y en las búsquedas de empresas contratantes.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 2. EXPERIENCIA LABORAL */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#0F7E8E]" />
                <div>
                  <h4 className="font-display font-bold text-base text-[#0C336B]">
                    2. Experiencia Laboral
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Cálculo automático de años y meses en tu empleo actual y anteriores
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {experienceSummary.validEntries > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {experienceSummary.currentMonths > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-[#F0FDF4] border border-emerald-200 font-semibold text-[#15803D] inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Actual: {experienceSummary.currentLabel}
                      </span>
                    )}
                    {experienceSummary.previousMonths > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200 font-semibold text-[#0C336B] inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#0F7E8E]" />
                        Anteriores: {experienceSummary.previousLabel}
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 font-mono font-bold text-[#0F7E8E]">
                      Total: {experienceSummary.totalLabel}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={addExperience}
                  className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-300 text-xs font-semibold text-[#0C336B] hover:bg-slate-100 inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Agregar Experiencia Laboral
                </button>
              </div>
            </div>

            {draft.experiences.length === 0 ? (
              <p className="text-xs text-slate-500">
                No has agregado experiencia laboral todavía. Haz clic en "Agregar Experiencia Laboral".
              </p>
            ) : (
              <div className="space-y-4">
                {draft.experiences.map((exp, idx) => {
                  const expDuration = calculateExperienceDuration(
                    exp.startDate,
                    exp.endDate,
                    exp.isCurrent
                  );
                  return (
                  <div
                    key={exp.id}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#0C336B]">
                          Experiencia #{idx + 1}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md border font-mono text-[11px] font-semibold inline-flex items-center gap-1 ${
                            expDuration.isInvalidRange
                              ? 'bg-red-50 border-red-200 text-red-700'
                              : expDuration.hasValidDates
                                ? exp.isCurrent
                                  ? 'bg-[#F0FDF4] border-emerald-200 text-[#15803D]'
                                  : 'bg-white border-teal-200 text-[#0F7E8E]'
                                : 'bg-white border-slate-200 text-slate-500'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {expDuration.hasValidDates
                            ? `${exp.isCurrent ? 'Trabajo actual' : 'Trabajo anterior'}: ${expDuration.label}`
                            : expDuration.label}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeExperience(exp.id)}
                        className="text-red-600 hover:text-red-700 inline-flex items-center gap-1 font-medium"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Quitar
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Nombre de la Empresa
                        </label>
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                          placeholder="Ej. Banco Atlántida"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Puesto Desempeñado
                        </label>
                        <input
                          type="text"
                          value={exp.position}
                          onChange={(e) => updateExperience(exp.id, 'position', e.target.value)}
                          placeholder="Ej. Analista Financiero"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Último Salario (L o USD)
                        </label>
                        <input
                          type="text"
                          value={exp.lastSalary}
                          onChange={(e) => updateExperience(exp.id, 'lastSalary', e.target.value)}
                          placeholder="Ej. L 32,000 / USD 1,300"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Fecha de Inicio
                        </label>
                        <input
                          type="date"
                          value={exp.startDate}
                          onChange={(e) => updateExperience(exp.id, 'startDate', e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Fecha de Finalización
                        </label>
                        <input
                          type="date"
                          disabled={exp.isCurrent}
                          value={exp.isCurrent ? '' : exp.endDate}
                          onChange={(e) => updateExperience(exp.id, 'endDate', e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                        />
                      </div>
                      <label className="flex items-center gap-2 py-2.5 px-3 rounded-lg bg-white border border-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={exp.isCurrent}
                          onChange={(e) => updateExperience(exp.id, 'isCurrent', e.target.checked)}
                          className="accent-[#0F7E8E] w-4 h-4"
                        />
                        <span className="font-semibold text-[#0C336B]">
                          Es mi empleo actual
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="block font-semibold text-slate-700">
                            Principales Funciones (agregar una por una)
                          </label>
                          <span className="text-[11px] font-mono text-slate-500">
                            {getExperienceFunctionsList(exp).length} función(es) agregada(s)
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={newFunctionByExpId[exp.id] || ''}
                            onChange={(e) =>
                              setNewFunctionByExpId((prev) => ({
                                ...prev,
                                [exp.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddExperienceFunction(exp.id);
                              }
                            }}
                            placeholder="Ej. Elaborar conciliaciones contables y reportes financieros"
                            className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddExperienceFunction(exp.id)}
                            className="px-3.5 py-2 rounded-lg bg-[#0F7E8E] text-white font-semibold hover:bg-[#0C336B] transition-colors inline-flex items-center justify-center gap-1.5 shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Agregar Función
                          </button>
                        </div>

                        {getExperienceFunctionsList(exp).length > 0 && (
                          <div className="space-y-2">
                            {getExperienceFunctionsList(exp).map((fn, fnIdx) => (
                              <div key={`${exp.id}-fn-${fnIdx}`} className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-md bg-white border border-slate-200 text-[11px] font-mono font-bold text-[#0C336B] flex items-center justify-center shrink-0">
                                  {fnIdx + 1}
                                </span>
                                <input
                                  type="text"
                                  value={fn}
                                  onChange={(e) =>
                                    handleUpdateExperienceFunction(exp.id, fnIdx, e.target.value)
                                  }
                                  className="flex-1 px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveExperienceFunction(exp.id, fnIdx)}
                                  title="Quitar función"
                                  className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Motivo de Salida (si aplica)
                        </label>
                        <input
                          type="text"
                          disabled={exp.isCurrent}
                          value={exp.isCurrent ? 'Empleo actual' : exp.exitReason}
                          onChange={(e) => updateExperience(exp.id, 'exitReason', e.target.value)}
                          placeholder="Ej. Crecimiento profesional"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                        />
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. FORMACIÓN ACADÉMICA */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#0F7E8E]" />
                <div>
                  <h4 className="font-display font-bold text-base text-[#0C336B]">
                    3. Formación Académica
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Incluye Estudios Universitarios, Bachiller, Secundaria y Primaria
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={addExtraUniversityStudy}
                className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-300 text-xs font-semibold text-[#0C336B] hover:bg-slate-100 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar Estudio Universitario / Posgrado
              </button>
            </div>

            <div className="space-y-4">
              {draft.education.map((edu) => (
                <div
                  key={edu.id}
                  className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0C336B] text-sm">{edu.level}</span>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={edu.isCurrentlyStudying}
                        onChange={(e) =>
                          updateEducation(edu.id, 'isCurrentlyStudying', e.target.checked)
                        }
                        className="accent-[#0F7E8E] w-4 h-4"
                      />
                      <span className="font-semibold text-[#0F7E8E]">
                        Actualmente estudiando
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="md:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nombre de la Institución
                      </label>
                      <input
                        type="text"
                        value={edu.institution}
                        onChange={(e) => updateEducation(edu.id, 'institution', e.target.value)}
                        placeholder="Ej. UNAH / Instituto / Escuela"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Año de Inicio
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={edu.startYear}
                        onChange={(e) => updateEducation(edu.id, 'startYear', e.target.value)}
                        placeholder="Ej. 2018"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Año de Finalización
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        disabled={edu.isCurrentlyStudying}
                        value={edu.isCurrentlyStudying ? 'En curso' : edu.endYear}
                        onChange={(e) => updateEducation(edu.id, 'endYear', e.target.value)}
                        placeholder="Ej. 2022"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono disabled:bg-slate-100 disabled:text-[#0F7E8E]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Título Obtenido (o por obtener)
                    </label>
                    <input
                      type="text"
                      value={edu.degreeTitle}
                      onChange={(e) => updateEducation(edu.id, 'degreeTitle', e.target.value)}
                      placeholder="Ej. Licenciatura en Administración / Bachiller en Ciencias y Letras / Educación Primaria"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. CONOCIMIENTOS TÉCNICOS (5 por defecto + adicionales) */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#0F7E8E]" />
                <div>
                  <h4 className="font-display font-bold text-base text-[#0C336B]">
                    4. Conocimientos Técnicos
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Incluye 5 campos base por defecto; puedes agregar todos los conocimientos adicionales que desees
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={addTechnicalSkill}
                className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-300 text-xs font-semibold text-[#0C336B] hover:bg-slate-100 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar Conocimiento Adicional
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {draft.technicalSkills.map((sk, idx) => (
                <div
                  key={sk.id}
                  className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center gap-2"
                >
                  <span className="font-mono text-slate-400 font-semibold w-5 text-center shrink-0">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={sk.name}
                    onChange={(e) => updateSkill(sk.id, 'name', e.target.value)}
                    placeholder={`Conocimiento técnico #${idx + 1} (Ej. Excel, Power BI, SAP...)`}
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
                  />
                  <select
                    value={sk.level}
                    onChange={(e) => updateSkill(sk.id, 'level', e.target.value)}
                    className="px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md shrink-0"
                  >
                    <option value="Básico">Básico</option>
                    <option value="Intermedio">Intermedio</option>
                    <option value="Avanzado">Avanzado</option>
                    <option value="Experto">Experto</option>
                  </select>
                  {draft.technicalSkills.length > 5 && (
                    <button
                      type="button"
                      onClick={() => removeTechnicalSkill(sk.id)}
                      title="Eliminar conocimiento adicional"
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 5. REFERENCIAS LABORALES */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#0F7E8E]" />
                <h4 className="font-display font-bold text-base text-[#0C336B]">
                  5. Referencias Laborales
                </h4>
              </div>
              <button
                type="button"
                onClick={addReference}
                className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-300 text-xs font-semibold text-[#0C336B] hover:bg-slate-100 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar Referencia Laboral
              </button>
            </div>

            {draft.references.length === 0 ? (
              <p className="text-xs text-slate-500">
                No hay referencias laborales registradas. Haz clic en "Agregar Referencia Laboral".
              </p>
            ) : (
              <div className="space-y-3 text-xs">
                {draft.references.map((ref, idx) => (
                  <div
                    key={ref.id}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                  >
                    <div className="md:col-span-4">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nombre de quien fue su Jefe (#{idx + 1})
                      </label>
                      <input
                        type="text"
                        value={ref.supervisorName}
                        onChange={(e) =>
                          updateReference(ref.id, 'supervisorName', e.target.value)
                        }
                        placeholder="Ej. Ing. Marco Antonio Zelaya"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label className="block font-semibold text-slate-700 mb-1">Empresa</label>
                      <input
                        type="text"
                        value={ref.company}
                        onChange={(e) => updateReference(ref.id, 'company', e.target.value)}
                        placeholder="Ej. Grupo Terra"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Número de Teléfono
                      </label>
                      <input
                        type="tel"
                        value={ref.phone}
                        onChange={(e) => updateReference(ref.id, 'phone', e.target.value)}
                        placeholder="Ej. +504 9900-1122"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div className="md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeReference(ref.id)}
                        title="Eliminar referencia"
                        className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Save Footer */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-600">
              Al guardar, tu perfil actualizado quedará listo para postulaciones y enviaremos una confirmación al correo asociado ({draft.general.email || accountEmail || 'tu perfil'}).
            </span>
            <button
              type="submit"
              className="px-6 py-3 rounded-lg bg-[#0C336B] text-white text-sm font-semibold hover:bg-[#0F7E8E] transition-colors inline-flex items-center justify-center gap-2 shrink-0"
            >
              <Save className="w-4 h-4 text-[#EAB021]" />
              Guardar Perfil y Currículum Vitae
            </button>
          </div>
        </form>

        {onChangePassword && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#0F7E8E]" />
                <h4 className="font-display font-bold text-base text-[#0C336B]">
                  6. Seguridad de Cuenta y Cambio de Contraseña
                </h4>
              </div>
              <span className="text-xs text-slate-500">
                Correo asociado: <strong className="text-[#0C336B]">{draft.general.email || accountEmail || 'Sin definir'}</strong>
              </span>
            </div>

            {passwordStatus && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                  passwordStatus.type === 'success'
                    ? 'bg-[#F0FDF4] border-emerald-200 text-[#15803D]'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {passwordStatus.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{passwordStatus.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nueva Contraseña (mín. 6 caracteres)
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Ingresa nueva contraseña"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirmar Nueva Contraseña
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la nueva contraseña"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F7E8E]"
                />
              </div>
              <div>
                <button
                  type="button"
                  disabled={updatingPassword}
                  onClick={handlePasswordUpdate}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0F7E8E] text-white text-xs font-semibold hover:bg-[#0C336B] transition-colors disabled:opacity-60"
                >
                  {updatingPassword ? 'Actualizando...' : 'Actualizar Contraseña y Notificar'}
                </button>
              </div>
            </div>
          </section>
        )}
      </>
      ) : (
        /* FORMATTED DIGITAL CV PREVIEW MODE */
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          {/* Header with Photo */}
          <div className="pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              {draft.general.photoUrl ? (
                <img
                  src={draft.general.photoUrl}
                  alt={draft.general.fullName || 'Fotografía del candidato'}
                  className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-center shrink-0">
                  <User className="w-8 h-8 text-slate-400" />
                </div>
              )}
              <div>
                <h3 className="font-display text-2xl font-bold text-[#0C336B]">
                  {draft.general.fullName || 'Nombre pendiente'}
                </h3>
                <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  <span>DNI: <strong className="font-mono">{draft.general.nationalId || '—'}</strong></span>
                  <span>Nacimiento: <strong className="font-mono">{draft.general.birthDate || '—'}</strong></span>
                  <span>Ciudad: <strong>{draft.general.city || '—'}</strong></span>
                </div>
                <div className="text-xs text-[#0F7E8E] font-medium mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  <span>{draft.general.email || '—'}</span>
                  <span className="font-mono">{draft.general.phone || '—'}</span>
                  <span className="font-semibold text-[#0C336B]">
                    Disponibilidad: {draft.general.availability || 'Disponibilidad inmediata'}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className="px-3.5 py-2 rounded-lg bg-[#0C336B] text-white text-xs font-semibold hover:bg-[#0F7E8E] inline-flex items-center gap-1.5 shrink-0 no-print"
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar Información
            </button>
          </div>

          {/* Experience Preview */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display font-bold text-sm text-[#0C336B] uppercase tracking-wide">
                Experiencia Laboral
              </h4>
              {experienceSummary.validEntries > 0 && (
                <span className="text-xs font-mono font-semibold text-[#0F7E8E]">
                  Experiencia total acumulada: {experienceSummary.totalLabel}
                </span>
              )}
            </div>
            {draft.experiences.filter((e) => e.company.trim() || e.position.trim()).length === 0 ? (
              <p className="text-xs text-slate-500">Sin experiencia laboral registrada.</p>
            ) : (
              <div className="space-y-3">
                {draft.experiences
                  .filter((e) => e.company.trim() || e.position.trim())
                  .map((exp) => {
                    const expDuration = calculateExperienceDuration(
                      exp.startDate,
                      exp.endDate,
                      exp.isCurrent
                    );
                    return (
                      <div key={exp.id} className="p-4 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs space-y-1.5">
                        <div className="flex flex-wrap justify-between items-center gap-2">
                          <span className="font-bold text-sm text-[#0C336B]">
                            {exp.position || 'Puesto'} · {exp.company || 'Empresa'}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[#0F7E8E] font-semibold">
                              {exp.startDate || '—'} → {exp.isCurrent ? 'Empleo actual' : exp.endDate || '—'}
                            </span>
                            {expDuration.hasValidDates && (
                              <span
                                className={`px-2 py-0.5 rounded border font-mono text-[11px] font-bold ${
                                  exp.isCurrent
                                    ? 'bg-[#F0FDF4] text-[#15803D] border-emerald-200'
                                    : 'bg-white text-[#0C336B] border-slate-200'
                                }`}
                              >
                                {expDuration.label}
                              </span>
                            )}
                          </div>
                        </div>
                        {getExperienceFunctionsList(exp).length > 0 && (
                          <ul className="list-disc list-inside space-y-0.5 text-slate-700 leading-relaxed">
                            {getExperienceFunctionsList(exp).map((fn, fnIdx) => (
                              <li key={`${exp.id}-prev-fn-${fnIdx}`}>{fn}</li>
                            ))}
                          </ul>
                        )}
                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-slate-500 pt-1">
                          <span>Último salario: <strong className="text-slate-700">{exp.lastSalary || '—'}</strong></span>
                          {!exp.isCurrent && exp.exitReason && (
                            <span>Motivo de salida: <strong className="text-slate-700">{exp.exitReason}</strong></span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Education Preview */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-sm text-[#0C336B] uppercase tracking-wide">
              Formación Académica
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {draft.education.map((edu) => (
                <div key={edu.id} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#0C336B]">{edu.level}</span>
                    <span className="font-mono text-[#0F7E8E]">
                      {edu.startYear || '—'} – {edu.isCurrentlyStudying ? 'Actualmente estudiando' : edu.endYear || '—'}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-800">{edu.degreeTitle || 'Título pendiente'}</div>
                  <div className="text-slate-600">{edu.institution || 'Institución por completar'}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Technical Skills Preview */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-sm text-[#0C336B] uppercase tracking-wide">
              Conocimientos Técnicos ({nonEmptySkills.length})
            </h4>
            {nonEmptySkills.length === 0 ? (
              <p className="text-xs text-slate-500">Agrega tus conocimientos técnicos en el modo de edición.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
                {nonEmptySkills.map((sk) => (
                  <div key={sk.id} className="px-3 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 flex justify-between items-center">
                    <span className="font-semibold text-[#0C336B]">{sk.name}</span>
                    <span className="font-mono text-[#0F7E8E]">{sk.level}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* References Preview */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-sm text-[#0C336B] uppercase tracking-wide">
              Referencias Laborales
            </h4>
            {draft.references.filter((r) => r.supervisorName.trim() || r.company.trim()).length === 0 ? (
              <p className="text-xs text-slate-500">Sin referencias laborales registradas.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {draft.references
                  .filter((r) => r.supervisorName.trim() || r.company.trim())
                  .map((ref) => (
                    <div key={ref.id} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
                      <div className="font-bold text-[#0C336B]">{ref.supervisorName || 'Jefe inmediato'}</div>
                      <div className="text-slate-600">{ref.company || 'Empresa'}</div>
                      <div className="font-mono text-[#0F7E8E] mt-1">{ref.phone || 'Teléfono pendiente'}</div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
