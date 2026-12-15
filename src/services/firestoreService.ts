import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  MASTER_ADMIN_EMAIL,
  OperationType,
} from '../firebase';
import {
  CandidateCvData,
  CandidateNotification,
  DemoRequestLead,
  JobApplication,
  JobPosting,
  ProfileRole,
  ProvisionedAccount,
} from '../types/optimum';

export interface FirestoreUserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: ProfileRole;
  accountId: string;
  organization?: string;
  city?: string;
  country?: string;
}

export interface LoadedFirestoreWorkspace {
  accounts: ProvisionedAccount[];
  demoLeads: DemoRequestLead[];
  cvProfiles: Record<string, CandidateCvData>;
  jobPostings: JobPosting[];
  jobApplications: JobApplication[];
  candidateNotifications: CandidateNotification[];
}

function sanitizeId(raw: string, fallbackPrefix = 'DOC'): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  const sliced = cleaned.slice(0, 128);
  return sliced.length > 0 ? sliced : `${fallbackPrefix}_${Date.now()}`;
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val.trim() : fallback;
  return str.slice(0, maxLen);
}

function clampOptStr(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    if (
      value instanceof Timestamp ||
      (typeof (value as { _methodName?: string })._methodName === 'string')
    ) {
      return value;
    }
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, stripUndefined(v)]);
    return Object.fromEntries(entries) as T;
  }
  return value;
}

function timestampToIsoDate(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString().slice(0, 10);
  }
  if (typeof val === 'string' && val.length >= 10) {
    return val.slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function timestampToDateTimeLabel(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString().replace('T', ' ').slice(0, 16);
  }
  if (typeof val === 'string' && val.length >= 4) {
    return val.slice(0, 40);
  }
  return new Date().toISOString().replace('T', ' ').slice(0, 16);
}

function sanitizeAccountPayload(
  account: ProvisionedAccount,
  ownerUid: string,
  includeCreatedAt: boolean
): Record<string, unknown> {
  const safeId = sanitizeId(account.id, 'ACC');
  const safeLogo =
    account.logoUrl && account.logoUrl.length <= 65536 ? account.logoUrl : undefined;
  const base: Record<string, unknown> = {
    id: safeId,
    ownerUid: sanitizeId(ownerUid, 'UID'),
    role: account.role,
    fullName: clampStr(account.fullName || 'Usuario Optimum Talent', 160, 'Usuario'),
    organization: clampStr(account.organization || 'Optimum Talent', 200, 'Optimum Talent'),
    email: clampStr(account.email, 200, 'sin-correo@optimumtalent.hn'),
    city: clampStr(account.city || 'Tegucigalpa', 120, 'Tegucigalpa'),
    country: clampStr(account.country || 'Honduras', 80, 'Honduras'),
    planTier: account.planTier,
    status: account.status === 'Suspendido' ? 'Suspendido' : 'Activo',
    createdBy: clampStr(account.createdBy || MASTER_ADMIN_EMAIL, 200, MASTER_ADMIN_EMAIL),
    logoUrl: safeLogo,
    isDemo: typeof account.isDemo === 'boolean' ? account.isDemo : undefined,
    demoDurationDays:
      typeof account.demoDurationDays === 'number'
        ? Math.min(365, Math.max(1, account.demoDurationDays))
        : undefined,
    demoStartedAt: clampOptStr(account.demoStartedAt, 32),
    demoExpiresAt: clampOptStr(account.demoExpiresAt, 32),
    updatedAt: serverTimestamp(),
  };
  if (includeCreatedAt) {
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
}

function sanitizeCvPayload(
  accountId: string,
  ownerUid: string,
  cv: CandidateCvData,
  includeCreatedAt: boolean
): Record<string, unknown> {
  const safeId = sanitizeId(accountId, 'ACC');
  const safePhoto =
    cv.general.photoUrl && cv.general.photoUrl.length <= 65536
      ? cv.general.photoUrl
      : undefined;
  const base: Record<string, unknown> = {
    accountId: safeId,
    ownerUid: sanitizeId(ownerUid, 'UID'),
    general: stripUndefined({
      fullName: clampStr(cv.general.fullName, 160),
      nationalId: clampStr(cv.general.nationalId, 60),
      birthDate: clampStr(cv.general.birthDate, 32),
      city: clampStr(cv.general.city, 120),
      email: clampStr(cv.general.email, 200),
      phone: clampStr(cv.general.phone, 60),
      availability: clampOptStr(cv.general.availability, 120),
      photoUrl: safePhoto,
    }),
    experiences: (cv.experiences || []).slice(0, 25),
    education: (cv.education || []).slice(0, 15),
    technicalSkills: (cv.technicalSkills || []).slice(0, 40),
    references: (cv.references || []).slice(0, 15),
    updatedAt: serverTimestamp(),
  };
  if (includeCreatedAt) {
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
}

function sanitizeJobPayload(
  job: JobPosting,
  createdByUid: string,
  includeCreatedAt: boolean
): Record<string, unknown> {
  const safeId = sanitizeId(job.id, 'JOB');
  const base: Record<string, unknown> = {
    id: safeId,
    title: clampStr(job.title, 200, 'Plaza Vacante'),
    companyName: clampStr(job.companyName, 200, 'Empresa'),
    department: clampStr(job.department, 140, 'General'),
    city: clampStr(job.city, 120, 'Tegucigalpa'),
    country: clampStr(job.country, 80, 'Honduras'),
    modality: job.modality,
    salaryRange: clampStr(job.salaryRange, 140, 'A convenir'),
    description: clampStr(job.description || '', 4000, ''),
    requirements: stripUndefined({
      minEducationLevel: job.requirements?.minEducationLevel || 'Estudios Universitarios',
      minExperienceYears: Math.min(
        60,
        Math.max(0, Number(job.requirements?.minExperienceYears || 0))
      ),
      requiredSkills: (job.requirements?.requiredSkills || [])
        .slice(0, 25)
        .map((s) => clampStr(s, 100))
        .filter(Boolean),
      mainFunctions:
        Array.isArray(job.requirements?.mainFunctions) &&
        job.requirements.mainFunctions.length > 0
          ? job.requirements.mainFunctions
              .slice(0, 25)
              .map((fn) => clampStr(fn, 240))
              .filter(Boolean)
          : undefined,
      minMatchPercentage: Number.isFinite(Number(job.requirements?.minMatchPercentage))
        ? Math.min(100, Math.max(0, Math.round(Number(job.requirements?.minMatchPercentage))))
        : 70,
      additionalNotes: clampOptStr(job.requirements?.additionalNotes, 1000),
    }),
    status: job.status,
    createdByRole: job.createdByRole,
    createdByAccountId: sanitizeId(job.createdByAccountId || 'ACC-MASTER-01', 'ACC'),
    createdByUid: sanitizeId(createdByUid, 'UID'),
    createdByEmail: clampStr(job.createdByEmail || MASTER_ADMIN_EMAIL, 200, MASTER_ADMIN_EMAIL),
    approvedAt: clampOptStr(job.approvedAt, 32),
    approvedBy: clampOptStr(job.approvedBy, 200),
    updatedAt: serverTimestamp(),
  };
  if (includeCreatedAt) {
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
}

function sanitizeApplicationPayload(
  app: JobApplication,
  candidateUid: string,
  companyOwnerUid: string | undefined,
  includeCreatedAt: boolean
): Record<string, unknown> {
  const safeId = sanitizeId(app.id, 'APP');
  const base: Record<string, unknown> = {
    id: safeId,
    jobId: sanitizeId(app.jobId, 'JOB'),
    jobTitle: clampStr(app.jobTitle, 200, 'Vacante'),
    companyName: clampStr(app.companyName, 200, 'Empresa'),
    companyOwnerUid: companyOwnerUid ? sanitizeId(companyOwnerUid, 'UID') : undefined,
    candidateAccountId: sanitizeId(app.candidateAccountId, 'ACC'),
    candidateUid: sanitizeId(candidateUid, 'UID'),
    candidateName: clampStr(app.candidateName, 160, 'Candidato'),
    candidateEmail: clampStr(app.candidateEmail, 200, 'candidato@optimumtalent.hn'),
    candidateCity: clampStr(app.candidateCity || 'Tegucigalpa', 120, 'Tegucigalpa'),
    appliedAt: clampStr(app.appliedAt || new Date().toISOString().slice(0, 10), 32),
    status: app.status,
    matchPercentage:
      typeof app.matchPercentage === 'number'
        ? Math.min(100, Math.max(0, app.matchPercentage))
        : undefined,
    autoDecision: app.autoDecision,
    autoDecisionNote: clampOptStr(app.autoDecisionNote, 1000),
    evaluatedAt: clampOptStr(app.evaluatedAt, 40),
    rejectionEmail: app.rejectionEmail,
    followUpMessages: app.followUpMessages
      ? app.followUpMessages.slice(0, 30)
      : undefined,
    advanceNotifications: app.advanceNotifications
      ? app.advanceNotifications.slice(0, 30)
      : undefined,
    employmentApplicationForm: app.employmentApplicationForm,
    updatedAt: serverTimestamp(),
  };
  if (includeCreatedAt) {
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
}

function sanitizeNotificationPayload(
  notif: CandidateNotification,
  candidateUid: string,
  includeCreatedAt: boolean
): Record<string, unknown> {
  const safeId = sanitizeId(notif.id, 'NOTIF');
  const base: Record<string, unknown> = {
    id: safeId,
    candidateAccountId: sanitizeId(notif.candidateAccountId, 'ACC'),
    candidateUid: sanitizeId(candidateUid, 'UID'),
    type: notif.type,
    title: clampStr(notif.title, 260, 'Notificación'),
    message: clampStr(notif.message, 2000, 'Actualización en plataforma'),
    createdDateLabel: clampOptStr(notif.createdAt, 40),
    read: Boolean(notif.read),
    jobId: clampOptStr(notif.jobId, 128),
    jobTitle: clampOptStr(notif.jobTitle, 200),
    companyName: clampOptStr(notif.companyName, 200),
    applicationId: clampOptStr(notif.applicationId, 128),
    previousStage: clampOptStr(notif.previousStage, 60),
    newStage: clampOptStr(notif.newStage, 60),
    channels: notif.channels,
    updatedAt: serverTimestamp(),
  };
  if (includeCreatedAt) {
    base.createdAt = serverTimestamp();
  }
  return stripUndefined(base);
}

export async function ensureUserAndAccountFromGoogleAuth(params: {
  firebaseUser: User;
  preferredRole: ProfileRole;
  existingAccounts: ProvisionedAccount[];
}): Promise<{
  userProfile: FirestoreUserProfile;
  account: ProvisionedAccount;
  isNewlyCreated: boolean;
}> {
  const { firebaseUser, preferredRole, existingAccounts } = params;
  const email = (firebaseUser.email || '').trim().toLowerCase();
  const isMasterEmail = email === MASTER_ADMIN_EMAIL.toLowerCase();

  if (preferredRole === 'master' && !isMasterEmail) {
    throw new Error(
      `Acceso denegado: el correo ${firebaseUser.email || ''} no corresponde al Usuario Maestro autorizado (${MASTER_ADMIN_EMAIL}).`
    );
  }

  // 1. Ensure /admins/{uid} if master admin
  if (isMasterEmail) {
    const adminPath = `admins/${firebaseUser.uid}`;
    try {
      const adminRef = doc(db, 'admins', firebaseUser.uid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: firebaseUser.uid,
          email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, adminPath);
    }
  }

  // 2. Check existing /users/{uid}
  const userPath = `users/${firebaseUser.uid}`;
  let existingUserProfile: FirestoreUserProfile | null = null;
  try {
    const userSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (userSnap.exists()) {
      const d = userSnap.data();
      existingUserProfile = {
        uid: String(d.uid),
        email: String(d.email),
        displayName: String(d.displayName),
        role: d.role as ProfileRole,
        accountId: String(d.accountId),
        organization: typeof d.organization === 'string' ? d.organization : undefined,
        city: typeof d.city === 'string' ? d.city : undefined,
        country: typeof d.country === 'string' ? d.country : undefined,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  // 3. Look up matching account in Firestore by email (or local accounts)
  let matchedFsAccount: ProvisionedAccount | null = null;
  try {
    const q = query(collection(db, 'accounts'), where('email', '==', firebaseUser.email || email), limit(5));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const d = snap.docs[0].data();
      matchedFsAccount = {
        id: String(d.id),
        role: d.role as ProfileRole,
        fullName: String(d.fullName),
        organization: String(d.organization),
        email: String(d.email),
        accessCode: 'GOOGLE-OAUTH',
        city: String(d.city),
        country: String(d.country),
        planTier: d.planTier as ProvisionedAccount['planTier'],
        status: d.status as ProvisionedAccount['status'],
        createdBy: String(d.createdBy),
        createdAt: timestampToIsoDate(d.createdAt),
        logoUrl: typeof d.logoUrl === 'string' ? d.logoUrl : undefined,
        isDemo: typeof d.isDemo === 'boolean' ? d.isDemo : undefined,
        demoDurationDays:
          typeof d.demoDurationDays === 'number' ? d.demoDurationDays : undefined,
        demoStartedAt: typeof d.demoStartedAt === 'string' ? d.demoStartedAt : undefined,
        demoExpiresAt: typeof d.demoExpiresAt === 'string' ? d.demoExpiresAt : undefined,
      };
      // Claim ownership if pre-provisioned by admin and currently owned by someone else
      if (d.ownerUid !== firebaseUser.uid && d.status === 'Activo') {
        await updateDoc(doc(db, 'accounts', matchedFsAccount.id), {
          ownerUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'accounts');
  }

  // Fallback check against local seeded accounts if email matches
  const matchedLocalAccount =
    matchedFsAccount ||
    existingAccounts.find((a) => a.email.toLowerCase() === email) ||
    null;

  if (preferredRole === 'company') {
    const companyAcc =
      matchedFsAccount?.role === 'company'
        ? matchedFsAccount
        : matchedLocalAccount?.role === 'company'
          ? matchedLocalAccount
          : null;

    if (!companyAcc && !isMasterEmail) {
      throw new Error(
        `Tu correo (${firebaseUser.email || ''}) aún no tiene un perfil Empresarial aprobado en Firestore. Solicita el alta al Usuario Maestro o ingresa como Candidato.`
      );
    }

    if (companyAcc && companyAcc.status === 'Suspendido') {
      throw new Error('Esta cuenta empresarial se encuentra suspendida.');
    }
  }

  const effectiveRole: ProfileRole = isMasterEmail
    ? preferredRole === 'master'
      ? 'master'
      : existingUserProfile?.role || preferredRole
    : preferredRole === 'company'
      ? 'company'
      : existingUserProfile?.role === 'company' && matchedFsAccount?.role === 'company'
        ? 'company'
        : 'candidate';

  const accountId =
    existingUserProfile?.accountId ||
    matchedFsAccount?.id ||
    matchedLocalAccount?.id ||
    (effectiveRole === 'master'
      ? 'ACC-MASTER-01'
      : `ACC-${effectiveRole.toUpperCase()}-${firebaseUser.uid.slice(0, 8)}`);

  const resolvedAccount: ProvisionedAccount = matchedFsAccount ||
    matchedLocalAccount || {
      id: accountId,
      role: effectiveRole,
      fullName:
        firebaseUser.displayName?.trim() ||
        (effectiveRole === 'master' ? 'Administrador Maestro' : 'Usuario Optimum Talent'),
      organization:
        effectiveRole === 'master'
          ? 'Optimum Talent S.A.'
          : effectiveRole === 'company'
            ? 'Empresa Autorizada'
            : 'Perfil Profesional Verificado',
      email: firebaseUser.email || email,
      accessCode: 'GOOGLE-OAUTH',
      city: 'Tegucigalpa',
      country: 'Honduras',
      planTier: effectiveRole === 'master' ? 'Enterprise' : 'Básico',
      status: 'Activo',
      createdBy: effectiveRole === 'master' ? MASTER_ADMIN_EMAIL : 'Google Sign-In',
      createdAt: new Date().toISOString().slice(0, 10),
    };

  // Ensure account exists in Firestore when self-registering candidate or master
  if (!matchedFsAccount && (isMasterEmail || effectiveRole === 'candidate')) {
    const accPath = `accounts/${resolvedAccount.id}`;
    try {
      const accSnap = await getDoc(doc(db, 'accounts', resolvedAccount.id));
      if (!accSnap.exists()) {
        await setDoc(
          doc(db, 'accounts', resolvedAccount.id),
          sanitizeAccountPayload(resolvedAccount, firebaseUser.uid, true)
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, accPath);
    }
  }

  // Ensure /users/{uid} exists
  const nextUserProfile: FirestoreUserProfile = existingUserProfile || {
    uid: firebaseUser.uid,
    email: firebaseUser.email || email,
    displayName: clampStr(
      firebaseUser.displayName || resolvedAccount.fullName,
      160,
      'Usuario'
    ),
    role: effectiveRole,
    accountId: resolvedAccount.id,
    organization: resolvedAccount.organization,
    city: resolvedAccount.city,
    country: resolvedAccount.country,
  };

  if (!existingUserProfile) {
    try {
      await setDoc(
        doc(db, 'users', firebaseUser.uid),
        stripUndefined({
          ...nextUserProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }

  return {
    userProfile: nextUserProfile,
    account: resolvedAccount,
    isNewlyCreated: !existingUserProfile && !matchedFsAccount && !matchedLocalAccount,
  };
}

export async function loadPlatformDataFromFirestore(params: {
  firebaseUser: User;
  role: ProfileRole;
  accountId: string;
}): Promise<LoadedFirestoreWorkspace> {
  const { firebaseUser, role, accountId } = params;
  const uid = firebaseUser.uid;
  const isAdminUser =
    role === 'master' ||
    (firebaseUser.email || '').toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();

  const loadedAccounts: ProvisionedAccount[] = [];
  const loadedLeads: DemoRequestLead[] = [];
  const loadedCvs: Record<string, CandidateCvData> = {};
  const loadedJobsMap = new Map<string, JobPosting>();
  const loadedApps: JobApplication[] = [];
  const loadedNotifs: CandidateNotification[] = [];

  // 1. Accounts
  try {
    const accQuery = isAdminUser
      ? query(collection(db, 'accounts'), limit(50))
      : query(collection(db, 'accounts'), where('ownerUid', '==', uid), limit(25));
    const snap = await getDocs(accQuery);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      loadedAccounts.push({
        id: String(d.id),
        role: d.role as ProfileRole,
        fullName: String(d.fullName),
        organization: String(d.organization),
        email: String(d.email),
        accessCode: 'GOOGLE-OAUTH',
        city: String(d.city),
        country: String(d.country),
        planTier: d.planTier as ProvisionedAccount['planTier'],
        status: d.status as ProvisionedAccount['status'],
        createdBy: String(d.createdBy),
        createdAt: timestampToIsoDate(d.createdAt),
        logoUrl: typeof d.logoUrl === 'string' ? d.logoUrl : undefined,
        isDemo: typeof d.isDemo === 'boolean' ? d.isDemo : undefined,
        demoDurationDays:
          typeof d.demoDurationDays === 'number' ? d.demoDurationDays : undefined,
        demoStartedAt: typeof d.demoStartedAt === 'string' ? d.demoStartedAt : undefined,
        demoExpiresAt: typeof d.demoExpiresAt === 'string' ? d.demoExpiresAt : undefined,
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'accounts');
  }

  // 2. Demo Leads (admin or creator)
  if (isAdminUser || role === 'company') {
    try {
      const leadsQuery = isAdminUser
        ? query(collection(db, 'demoLeads'), limit(50))
        : query(collection(db, 'demoLeads'), where('ownerUid', '==', uid), limit(50));
      const snap = await getDocs(leadsQuery);
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        loadedLeads.push({
          id: String(d.id),
          contactName: String(d.contactName),
          companyName: String(d.companyName),
          email: String(d.email),
          whatsapp: String(d.whatsapp),
          country: String(d.country),
          planInterest: d.planInterest as DemoRequestLead['planInterest'],
          status: d.status as DemoRequestLead['status'],
          submittedAt: String(d.submittedAt),
          source: d.source as DemoRequestLead['source'],
          linkedAccountId:
            typeof d.linkedAccountId === 'string' ? d.linkedAccountId : undefined,
          demoExpiresAt:
            typeof d.demoExpiresAt === 'string' ? d.demoExpiresAt : undefined,
        });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'demoLeads');
    }
  }

  // 3. CV Profiles
  try {
    const cvQuery =
      isAdminUser || role === 'company'
        ? query(collection(db, 'cvProfiles'), limit(50))
        : query(collection(db, 'cvProfiles'), where('ownerUid', '==', uid), limit(10));
    const snap = await getDocs(cvQuery);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      loadedCvs[String(d.accountId || docSnap.id)] = {
        general: d.general as CandidateCvData['general'],
        experiences: (d.experiences || []) as CandidateCvData['experiences'],
        education: (d.education || []) as CandidateCvData['education'],
        technicalSkills: (d.technicalSkills || []) as CandidateCvData['technicalSkills'],
        references: (d.references || []) as CandidateCvData['references'],
        updatedAt: timestampToDateTimeLabel(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'cvProfiles');
  }

  // 4. Job Postings (scoped safely to avoid permission errors)
  const mapJobDoc = (d: Record<string, unknown>): JobPosting => ({
    id: String(d.id),
    title: String(d.title),
    companyName: String(d.companyName),
    department: String(d.department),
    city: String(d.city),
    country: String(d.country),
    modality: d.modality as JobPosting['modality'],
    salaryRange: String(d.salaryRange),
    description: String(d.description || ''),
    requirements: (() => {
      const req = (d.requirements || {}) as Record<string, unknown>;
      const rawPct = Number(req.minMatchPercentage);
      return {
        minEducationLevel: (req.minEducationLevel as JobPosting['requirements']['minEducationLevel']) || 'Estudios Universitarios',
        minExperienceYears: Number.isFinite(Number(req.minExperienceYears)) ? Number(req.minExperienceYears) : 0,
        requiredSkills: Array.isArray(req.requiredSkills) ? req.requiredSkills.map(String) : [],
        mainFunctions: Array.isArray(req.mainFunctions)
          ? req.mainFunctions.map(String).filter(Boolean)
          : [],
        minMatchPercentage: Number.isFinite(rawPct) ? Math.min(100, Math.max(0, Math.round(rawPct))) : 70,
        additionalNotes: typeof req.additionalNotes === 'string' ? req.additionalNotes : undefined,
      };
    })(),
    status: d.status as JobPosting['status'],
    createdByRole: d.createdByRole as ProfileRole,
    createdByAccountId: String(d.createdByAccountId),
    createdByEmail: String(d.createdByEmail),
    createdAt: timestampToIsoDate(d.createdAt),
    approvedAt: typeof d.approvedAt === 'string' ? d.approvedAt : undefined,
    approvedBy: typeof d.approvedBy === 'string' ? d.approvedBy : undefined,
  });

  try {
    if (isAdminUser) {
      const snap = await getDocs(query(collection(db, 'jobPostings'), limit(50)));
      snap.forEach((docSnap) => {
        const job = mapJobDoc(docSnap.data());
        loadedJobsMap.set(job.id, job);
      });
    } else {
      const pubSnap = await getDocs(
        query(collection(db, 'jobPostings'), where('status', '==', 'Publicada'), limit(50))
      );
      pubSnap.forEach((docSnap) => {
        const job = mapJobDoc(docSnap.data());
        loadedJobsMap.set(job.id, job);
      });
      if (role === 'company') {
        const ownSnap = await getDocs(
          query(
            collection(db, 'jobPostings'),
            where('createdByAccountId', '==', sanitizeId(accountId, 'ACC')),
            limit(50)
          )
        );
        ownSnap.forEach((docSnap) => {
          const job = mapJobDoc(docSnap.data());
          loadedJobsMap.set(job.id, job);
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'jobPostings');
  }

  // 5. Job Applications
  try {
    const appsQuery =
      isAdminUser || role === 'company'
        ? query(collection(db, 'jobApplications'), limit(50))
        : query(
            collection(db, 'jobApplications'),
            where('candidateUid', '==', uid),
            limit(50)
          );
    const snap = await getDocs(appsQuery);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      loadedApps.push({
        id: String(d.id),
        jobId: String(d.jobId),
        jobTitle: String(d.jobTitle),
        companyName: String(d.companyName),
        candidateAccountId: String(d.candidateAccountId),
        candidateName: String(d.candidateName),
        candidateEmail: String(d.candidateEmail),
        candidateCity: String(d.candidateCity || ''),
        appliedAt: String(d.appliedAt),
        status: d.status as JobApplication['status'],
        matchPercentage:
          typeof d.matchPercentage === 'number' ? d.matchPercentage : undefined,
        autoDecision: d.autoDecision as JobApplication['autoDecision'],
        autoDecisionNote:
          typeof d.autoDecisionNote === 'string' ? d.autoDecisionNote : undefined,
        evaluatedAt: typeof d.evaluatedAt === 'string' ? d.evaluatedAt : undefined,
        rejectionEmail: d.rejectionEmail as JobApplication['rejectionEmail'],
        followUpMessages: d.followUpMessages as JobApplication['followUpMessages'],
        advanceNotifications:
          d.advanceNotifications as JobApplication['advanceNotifications'],
        employmentApplicationForm:
          d.employmentApplicationForm as JobApplication['employmentApplicationForm'],
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'jobApplications');
  }

  // 6. Candidate Notifications
  if (isAdminUser || role === 'candidate') {
    try {
      const notifsQuery = isAdminUser
        ? query(collection(db, 'candidateNotifications'), limit(50))
        : query(
            collection(db, 'candidateNotifications'),
            where('candidateUid', '==', uid),
            limit(50)
          );
      const snap = await getDocs(notifsQuery);
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        loadedNotifs.push({
          id: String(d.id),
          candidateAccountId: String(d.candidateAccountId),
          type: d.type as CandidateNotification['type'],
          title: String(d.title),
          message: String(d.message),
          createdAt:
            typeof d.createdDateLabel === 'string'
              ? d.createdDateLabel
              : timestampToDateTimeLabel(d.createdAt),
          read: Boolean(d.read),
          jobId: typeof d.jobId === 'string' ? d.jobId : undefined,
          jobTitle: typeof d.jobTitle === 'string' ? d.jobTitle : undefined,
          companyName: typeof d.companyName === 'string' ? d.companyName : undefined,
          applicationId:
            typeof d.applicationId === 'string' ? d.applicationId : undefined,
          previousStage:
            typeof d.previousStage === 'string'
              ? (d.previousStage as CandidateNotification['previousStage'])
              : undefined,
          newStage:
            typeof d.newStage === 'string'
              ? (d.newStage as CandidateNotification['newStage'])
              : undefined,
          channels: d.channels as CandidateNotification['channels'],
        });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'candidateNotifications');
    }
  }

  return {
    accounts: loadedAccounts,
    demoLeads: loadedLeads,
    cvProfiles: loadedCvs,
    jobPostings: Array.from(loadedJobsMap.values()),
    jobApplications: loadedApps,
    candidateNotifications: loadedNotifs,
  };
}

export async function saveAccountToFirestore(
  account: ProvisionedAccount,
  ownerUid: string
): Promise<void> {
  const safeId = sanitizeId(account.id, 'ACC');
  const path = `accounts/${safeId}`;
  try {
    const ref = doc(db, 'accounts', safeId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, sanitizeAccountPayload(account, ownerUid, true));
    } else {
      const existingData = snap.data();
      const isSelfOwner = existingData.ownerUid === ownerUid;
      if (isSelfOwner) {
        const safeLogo =
          account.logoUrl && account.logoUrl.length <= 65536
            ? account.logoUrl
            : undefined;
        await updateDoc(
          ref,
          stripUndefined({
            fullName: clampStr(account.fullName, 160, 'Usuario'),
            organization: clampStr(account.organization, 200, 'Empresa'),
            city: clampStr(account.city, 120, 'Tegucigalpa'),
            country: clampStr(account.country, 80, 'Honduras'),
            logoUrl: safeLogo,
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        await updateDoc(ref, sanitizeAccountPayload(account, String(existingData.ownerUid), false));
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAccountFromFirestore(accountId: string): Promise<void> {
  const safeId = sanitizeId(accountId, 'ACC');
  const path = `accounts/${safeId}`;
  try {
    await deleteDoc(doc(db, 'accounts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveDemoLeadToFirestore(
  lead: DemoRequestLead,
  ownerUid: string
): Promise<void> {
  const safeId = sanitizeId(lead.id, 'LEAD');
  const path = `demoLeads/${safeId}`;
  try {
    const ref = doc(db, 'demoLeads', safeId);
    const snap = await getDoc(ref);
    const payload = stripUndefined({
      id: safeId,
      ownerUid: sanitizeId(snap.exists() ? String(snap.data().ownerUid) : ownerUid, 'UID'),
      contactName: clampStr(lead.contactName, 160, 'Contacto'),
      companyName: clampStr(lead.companyName, 200, 'Empresa'),
      email: clampStr(lead.email, 200, 'contacto@empresa.hn'),
      whatsapp: clampStr(lead.whatsapp, 60, '+504 0000-0000'),
      country: clampStr(lead.country, 80, 'Honduras'),
      planInterest: lead.planInterest,
      status: lead.status,
      submittedAt: clampStr(lead.submittedAt, 32),
      source: lead.source,
      linkedAccountId: clampOptStr(lead.linkedAccountId, 128),
      demoExpiresAt: clampOptStr(lead.demoExpiresAt, 32),
      updatedAt: serverTimestamp(),
      ...(snap.exists() ? {} : { createdAt: serverTimestamp() }),
    });
    if (!snap.exists()) {
      await setDoc(ref, payload);
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCvProfileToFirestore(
  accountId: string,
  ownerUid: string,
  cv: CandidateCvData
): Promise<void> {
  const safeId = sanitizeId(accountId, 'ACC');
  const path = `cvProfiles/${safeId}`;
  try {
    const ref = doc(db, 'cvProfiles', safeId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, sanitizeCvPayload(safeId, ownerUid, cv, true));
    } else {
      await updateDoc(
        ref,
        stripUndefined({
          general: sanitizeCvPayload(safeId, ownerUid, cv, false).general,
          experiences: (cv.experiences || []).slice(0, 25),
          education: (cv.education || []).slice(0, 15),
          technicalSkills: (cv.technicalSkills || []).slice(0, 40),
          references: (cv.references || []).slice(0, 15),
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveJobPostingToFirestore(
  job: JobPosting,
  actorUid: string
): Promise<void> {
  const safeId = sanitizeId(job.id, 'JOB');
  const path = `jobPostings/${safeId}`;
  try {
    const ref = doc(db, 'jobPostings', safeId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, sanitizeJobPayload(job, actorUid, true));
    } else {
      const existingData = snap.data();
      await updateDoc(
        ref,
        sanitizeJobPayload(job, String(existingData.createdByUid || actorUid), false)
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteJobPostingFromFirestore(jobId: string): Promise<void> {
  const safeId = sanitizeId(jobId, 'JOB');
  const path = `jobPostings/${safeId}`;
  try {
    await deleteDoc(doc(db, 'jobPostings', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveJobApplicationToFirestore(
  app: JobApplication,
  candidateUid: string,
  companyOwnerUid?: string
): Promise<void> {
  const safeId = sanitizeId(app.id, 'APP');
  const path = `jobApplications/${safeId}`;
  try {
    const ref = doc(db, 'jobApplications', safeId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(
        ref,
        sanitizeApplicationPayload(app, candidateUid, companyOwnerUid, true)
      );
    } else {
      const d = snap.data();
      const existingCandUid = String(d.candidateUid || candidateUid);
      const isCandSelf = existingCandUid === candidateUid && d.status === app.status;
      if (isCandSelf) {
        await updateDoc(
          ref,
          stripUndefined({
            followUpMessages: (app.followUpMessages || []).slice(0, 30),
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        await updateDoc(
          ref,
          stripUndefined({
            status: app.status,
            companyName: clampStr(app.companyName, 200, 'Empresa'),
            matchPercentage: app.matchPercentage,
            autoDecision: app.autoDecision,
            autoDecisionNote: clampOptStr(app.autoDecisionNote, 1000),
            evaluatedAt: clampOptStr(app.evaluatedAt, 40),
            rejectionEmail: app.rejectionEmail,
            advanceNotifications: app.advanceNotifications
              ? app.advanceNotifications.slice(0, 30)
              : undefined,
            updatedAt: serverTimestamp(),
          })
        );
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveNotificationToFirestore(
  notif: CandidateNotification,
  candidateUid: string
): Promise<void> {
  const safeId = sanitizeId(notif.id, 'NOTIF');
  const path = `candidateNotifications/${safeId}`;
  try {
    const ref = doc(db, 'candidateNotifications', safeId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, sanitizeNotificationPayload(notif, candidateUid, true));
    } else {
      await updateDoc(ref, {
        read: Boolean(notif.read),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
