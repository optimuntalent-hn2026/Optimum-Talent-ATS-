import { jsPDF } from 'jspdf';
import {
  CandidateCvData,
  EmploymentApplicationFormData,
  EmploymentHistoryEntryForm,
  ProvisionedAccount,
} from '../types/optimum';

const LOGO_PATH = '/assets/aistudio/Logo_OT_2026_render_28ef03ec.png';

const EMPTY_HISTORY_ENTRY: EmploymentHistoryEntryForm = {
  companyName: '',
  positionHeld: '',
  startDate: '',
  endDate: '',
  lastSalary: '',
  exitReason: '',
  additionalBenefits: '',
};

function getHighestAcademicLabel(cv?: CandidateCvData): string {
  if (!cv) return '';
  const priority = ['Estudios Universitarios', 'Bachiller', 'Secundaria', 'Primaria'];
  for (const level of priority) {
    const found = cv.education.find(
      (ed) => ed.level === level && (ed.institution.trim() || ed.degreeTitle.trim())
    );
    if (found) {
      return found.degreeTitle.trim()
        ? `${found.level} — ${found.degreeTitle.trim()}`
        : found.level;
    }
  }
  return '';
}

export function buildDefaultEmploymentForm(
  cv?: CandidateCvData,
  account?: Partial<ProvisionedAccount>,
  overrides?: Partial<EmploymentApplicationFormData>
): EmploymentApplicationFormData {
  const today = new Date().toISOString().slice(0, 10);
  const filledExps = (cv?.experiences || []).filter(
    (e) => e.company.trim() || e.position.trim()
  );

  const mapExp = (idx: number): EmploymentHistoryEntryForm => {
    const exp = filledExps[idx];
    if (!exp) return { ...EMPTY_HISTORY_ENTRY };
    return {
      companyName: exp.company || '',
      positionHeld: exp.position || '',
      startDate: exp.startDate || '',
      endDate: exp.isCurrent ? 'Actualidad' : exp.endDate || '',
      lastSalary: exp.lastSalary || '',
      exitReason: exp.isCurrent ? 'Actualmente laborando' : exp.exitReason || '',
      additionalBenefits: '',
    };
  };

  const hasCurrentJob = filledExps.some((e) => e.isCurrent);
  const topSkills = (cv?.technicalSkills || [])
    .filter((s) => s.name.trim())
    .slice(0, 5)
    .map((s) => `${s.name.trim()} (${s.level})`)
    .join(', ');

  return {
    documentCode: 'RHR-01',
    version: '01',
    applicationDate: overrides?.applicationDate || today,
    fullName: overrides?.fullName ?? (cv?.general.fullName || account?.fullName || ''),
    birthDate: overrides?.birthDate ?? (cv?.general.birthDate || ''),
    countryOfResidence:
      overrides?.countryOfResidence ?? (account?.country || 'Honduras'),
    nationalId: overrides?.nationalId ?? (cv?.general.nationalId || ''),
    homeAddress: overrides?.homeAddress ?? (cv?.general.city || account?.city || ''),
    mobilePhone: overrides?.mobilePhone ?? (cv?.general.phone || ''),
    landlinePhone: overrides?.landlinePhone ?? '',
    academicLevel: overrides?.academicLevel ?? getHighestAcademicLabel(cv),
    currentlyWorking: overrides?.currentlyWorking ?? (hasCurrentJob ? 'Sí' : 'No'),
    currentOrLastEmployment: overrides?.currentOrLastEmployment ?? mapExp(0),
    previousEmployment1: overrides?.previousEmployment1 ?? mapExp(1),
    previousEmployment2: overrides?.previousEmployment2 ?? mapExp(2),
    greatestAchievementAndImpact:
      overrides?.greatestAchievementAndImpact ??
      (filledExps[0]?.responsibilities || ''),
    mainStrengths: overrides?.mainStrengths ?? topSkills,
    improvementOpportunities: overrides?.improvementOpportunities ?? '',
    willingToTakeTechnicalTest: overrides?.willingToTakeTechnicalTest ?? 'Sí',
    salaryExpectation:
      overrides?.salaryExpectation ?? (filledExps[0]?.lastSalary || ''),
    availability:
      overrides?.availability ??
      (cv?.general.availability || 'Disponibilidad inmediata'),
    completedAt: overrides?.completedAt || new Date().toISOString().replace('T', ' ').slice(0, 16),
  };
}

async function loadLogoDataUrl(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 200;
        canvas.height = img.naturalHeight || 200;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = LOGO_PATH;
  });
}

function sanitizeFilenamePart(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

export async function downloadEmploymentApplicationPdf(
  form: EmploymentApplicationFormData,
  meta?: { jobTitle?: string; companyName?: string }
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2; // ~191.9mm
  const logoDataUrl = await loadLogoDataUrl();

  const TEAL: [number, number, number] = [0, 107, 107];
  const INK: [number, number, number] = [15, 23, 42];
  const MUTED: [number, number, number] = [71, 85, 105];
  const BORDER: [number, number, number] = [30, 41, 59];

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);

  const drawTopDocumentHeader = (yStart: number, pageLabelPlaceholder: string): number => {
    const totalH = 24;
    const col1W = 28;
    const col3W = 48;
    const col2W = contentWidth - col1W - col3W;

    // Outer boxes
    doc.setFillColor(255, 255, 255);
    doc.rect(marginX, yStart, col1W, totalH, 'FD');
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, 'JPEG', marginX + 2, yStart + 2, col1W - 4, totalH - 4);
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...INK);
      doc.text('OPTIMUM\nTALENT', marginX + col1W / 2, yStart + 10, { align: 'center' });
    }

    // Center Top: Title
    const c2X = marginX + col1W;
    doc.rect(c2X, yStart, col2W, 10, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(0, 0, 0);
    doc.text('SOLICITUD DE EMPLEO', c2X + col2W / 2, yStart + 6.8, { align: 'center' });

    // Center Bottom: Elaborado por / fechas / Página
    const subY = yStart + 10;
    const subH = 14;
    const s1W = col2W * 0.34;
    const s2W = col2W * 0.44;
    const s3W = col2W - s1W - s2W;

    doc.rect(c2X, subY, s1W, subH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('Elaborado por:', c2X + 1.5, subY + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Optimun Talent', c2X + 1.5, subY + 11);

    doc.rect(c2X + s1W, subY, s2W, subH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.text('Elaborado el:', c2X + s1W + 1.5, subY + 4.2);
    doc.setFont('helvetica', 'normal');
    doc.text('11/6/2025', c2X + s1W + s2W - 1.5, subY + 6.5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text('Fecha ultima actualización', c2X + s1W + 1.5, subY + 10.2);
    doc.setFont('helvetica', 'normal');
    doc.text('11/6/2025', c2X + s1W + s2W - 1.5, subY + 13, { align: 'right' });

    doc.rect(c2X + s1W + s2W, subY, s3W, subH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.text(pageLabelPlaceholder, c2X + s1W + s2W + s3W / 2, subY + 8.5, {
      align: 'center',
    });

    // Right Column: CODIGO, Versión, Responsable
    const c3X = c2X + col2W;
    doc.rect(c3X, yStart, col3W, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('CODIGO: RHR-01', c3X + 2, yStart + 4.2);

    doc.rect(c3X, yStart + 6, col3W, 6, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.text('Versión: 01', c3X + 2, yStart + 10.2);

    doc.rect(c3X, yStart + 12, col3W, 12, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.text('Responsable de Aprobación:', c3X + 2, yStart + 16.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Gerente General', c3X + 2, yStart + 22);

    return yStart + totalH + 3.5;
  };

  let cursorY = drawTopDocumentHeader(10, 'Página 1 de 1');

  const ensureSpace = (neededH: number) => {
    if (cursorY + neededH > pageHeight - 13) {
      doc.addPage();
      cursorY = drawTopDocumentHeader(10, 'Página 2 de 2');
    }
  };

  const drawTealBar = (text: string, width = contentWidth, height = 5.2, xOffset = marginX) => {
    doc.setFillColor(...TEAL);
    doc.rect(xOffset, cursorY, width, height, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(text, xOffset + 2, cursorY + 3.6);
  };

  const drawLabeledGridRow = (
    cells: Array<{ label: string; value: string; width: number }>,
    labelH = 5.2,
    minValH = 6.2
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);

    const wrappedValues = cells.map((cell) => {
      const lines = doc.splitTextToSize((cell.value || '—').trim() || '—', cell.width - 3);
      return lines as string[];
    });

    const maxLines = Math.max(1, ...wrappedValues.map((l) => l.length));
    const valH = Math.max(minValH, maxLines * 3.8 + 2.5);
    ensureSpace(labelH + valH + 1);

    let x = marginX;
    cells.forEach((cell) => {
      doc.setFillColor(...TEAL);
      doc.rect(x, cursorY, cell.width, labelH, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.3);
      doc.setTextColor(255, 255, 255);
      const labelLines = doc.splitTextToSize(cell.label, cell.width - 2.5) as string[];
      doc.text(labelLines[0] || cell.label, x + 1.5, cursorY + 3.6);
      x += cell.width;
    });

    cursorY += labelH;
    x = marginX;
    cells.forEach((cell, idx) => {
      doc.setFillColor(255, 255, 255);
      doc.rect(x, cursorY, cell.width, valH, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...INK);
      doc.text(wrappedValues[idx], x + 1.5, cursorY + 4.1);
      x += cell.width;
    });

    cursorY += valH;
  };

  // Optional subtle vacancy reference strip
  if (meta?.jobTitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(
      `Plaza postulada: ${meta.jobTitle}${meta.companyName ? ` · ${meta.companyName}` : ''} · Registrado: ${form.completedAt || form.applicationDate}`,
      marginX,
      cursorY - 0.8
    );
    cursorY += 1.5;
  }

  // SECTION 1: Datos personales
  ensureSpace(32);
  drawTealBar('Datos personales', contentWidth * 0.34);
  cursorY += 5.2;

  const wNombre = contentWidth * 0.34;
  const wFechaSol = contentWidth * 0.14;
  const wFechaNac = contentWidth * 0.14;
  const wPais = contentWidth * 0.14;
  const wDni = contentWidth - wNombre - wFechaSol - wFechaNac - wPais;

  drawLabeledGridRow([
    { label: 'Nombre completo', value: form.fullName, width: wNombre },
    { label: 'Fecha de solicitud', value: form.applicationDate, width: wFechaSol },
    { label: 'Fecha de nacimiento', value: form.birthDate, width: wFechaNac },
    { label: 'País de residencia', value: form.countryOfResidence, width: wPais },
    { label: 'DNI / Identificación', value: form.nationalId, width: wDni },
  ]);

  const wDir = contentWidth * 0.34;
  const wCel = contentWidth * 0.14;
  const wTel = contentWidth * 0.14;
  const wAcad = contentWidth - wDir - wCel - wTel;

  drawLabeledGridRow([
    { label: 'Dirección domicilio actual', value: form.homeAddress, width: wDir },
    { label: 'Celular', value: form.mobilePhone, width: wCel },
    { label: 'Teléfono fijo', value: form.landlinePhone || 'N/A', width: wTel },
    { label: 'Nivel académico', value: form.academicLevel, width: wAcad },
  ]);

  // SECTION 2: Información profesional
  ensureSpace(14);
  drawTealBar('Información profesional', wDir);
  cursorY += 5.2;

  doc.setFillColor(...TEAL);
  doc.rect(marginX, cursorY, wDir, 5.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text('¿Actualmente se encuentra laborando?', marginX + 1.5, cursorY + 3.8);

  doc.setFillColor(255, 255, 255);
  doc.rect(marginX + wDir, cursorY, 24, 5.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...INK);
  doc.text(form.currentlyWorking, marginX + wDir + 12, cursorY + 3.9, { align: 'center' });
  cursorY += 8.5;

  // SECTION 3, 4, 5: Employment History Blocks
  const drawEmploymentBlock = (
    heading: string,
    entry: EmploymentHistoryEntryForm
  ) => {
    const wCol1 = contentWidth * 0.34;
    const wCol2 = contentWidth * 0.38;
    const wCol3 = contentWidth - wCol1 - wCol2;

    ensureSpace(34);

    // Heading teal bar + company value row
    drawTealBar(heading, contentWidth, 5);
    cursorY += 5;

    const compLines = doc.splitTextToSize(
      entry.companyName.trim() || '—',
      contentWidth - 3
    ) as string[];
    const compH = Math.max(5.6, compLines.length * 3.8 + 2);
    doc.setFillColor(255, 255, 255);
    doc.rect(marginX, cursorY, contentWidth, compH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...INK);
    doc.text(compLines, marginX + 1.5, cursorY + 4);
    cursorY += compH;

    // Puesto desempeñado
    drawTealBar('Puesto desempeñado', contentWidth, 5);
    cursorY += 5;
    const posLines = doc.splitTextToSize(
      entry.positionHeld.trim() || '—',
      contentWidth - 3
    ) as string[];
    const posH = Math.max(5.6, posLines.length * 3.8 + 2);
    doc.setFillColor(255, 255, 255);
    doc.rect(marginX, cursorY, contentWidth, posH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...INK);
    doc.text(posLines, marginX + 1.5, cursorY + 4);
    cursorY += posH;

    // Fecha de inicio | Fecha de finalización | Ultimo Salario
    drawLabeledGridRow(
      [
        { label: 'Fecha de inicio', value: entry.startDate, width: wCol1 },
        { label: 'Fecha de finalización', value: entry.endDate, width: wCol2 },
        { label: 'Ultimo Salario', value: entry.lastSalary, width: wCol3 },
      ],
      4.8,
      5.6
    );

    // Motivo de salida | Beneficios adicionales
    drawLabeledGridRow(
      [
        { label: 'Motivo de salida', value: entry.exitReason, width: wCol1 },
        {
          label: 'Beneficios adicionales',
          value: entry.additionalBenefits || '—',
          width: wCol2 + wCol3,
        },
      ],
      4.8,
      5.6
    );

    cursorY += 2.5;
  };

  drawEmploymentBlock('Empleo actual/Ultimo empleo', form.currentOrLastEmployment);
  drawEmploymentBlock('Empleo anterior', form.previousEmployment1);
  drawEmploymentBlock('Empleo anterior', form.previousEmployment2);

  // SECTION 6: Open Questions & Conditions
  const drawQuestionRow = (question: string, answer: string, width = contentWidth) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const ansLines = doc.splitTextToSize((answer || '—').trim() || '—', width - 3) as string[];
    const ansH = Math.max(6, ansLines.length * 3.8 + 2.2);
    const qH = 5;

    ensureSpace(qH + ansH + 1);

    doc.setFillColor(...TEAL);
    doc.rect(marginX, cursorY, width, qH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(question, marginX + 1.5, cursorY + 3.5);
    cursorY += qH;

    doc.setFillColor(255, 255, 255);
    doc.rect(marginX, cursorY, width, ansH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...INK);
    doc.text(ansLines, marginX + 1.5, cursorY + 4);
    cursorY += ansH;
  };

  drawQuestionRow(
    'Explique de manera breve ¿Cuál ha sido su mayor logro y cuál fue el impacto que generó dentro de la organización?',
    form.greatestAchievementAndImpact
  );
  drawQuestionRow('Mencione sus principales fortalezas', form.mainStrengths);
  drawQuestionRow('Identifique sus oportunidades de mejora', form.improvementOpportunities);
  drawQuestionRow(
    '¿Esta dispuesto a realizar una prueba técnica para medir sus conocimientos?',
    form.willingToTakeTechnicalTest
  );

  cursorY += 2;
  const compactW = contentWidth * 0.42;
  drawQuestionRow('¿Cuál es su pretensión salarial?', form.salaryExpectation, compactW);
  drawQuestionRow('¿Disponibilidad?', form.availability, compactW);

  // Update page numbers accurately if multi-page
  const totalPages = doc.getNumberOfPages();
  if (totalPages > 1) {
    for (let p = 1; p <= totalPages; p += 1) {
      doc.setPage(p);
      // Cover old page label area and stamp final X de Y
      const c2X = marginX + 28;
      const col2W = contentWidth - 28 - 48;
      const s1W = col2W * 0.34;
      const s2W = col2W * 0.44;
      const s3W = col2W - s1W - s2W;
      doc.setFillColor(255, 255, 255);
      doc.rect(c2X + s1W + s2W + 0.5, 20.5, s3W - 1, 13, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(0, 0, 0);
      doc.text(`Página ${p} de ${totalPages}`, c2X + s1W + s2W + s3W / 2, 28.5, {
        align: 'center',
      });
    }
  }

  const nameSlug = sanitizeFilenamePart(form.fullName || 'Candidato');
  const jobSlug = meta?.jobTitle ? `_${sanitizeFilenamePart(meta.jobTitle)}` : '';
  const filename = `Solicitud_Empleo_RHR-01_${nameSlug}${jobSlug}.pdf`;
  doc.save(filename);
}
