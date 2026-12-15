import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider, MASTER_ADMIN_EMAIL } from './firebase';
import {
  deleteAccountFromFirestore,
  deleteJobPostingFromFirestore,
  ensureUserAndAccountFromGoogleAuth,
  loadPlatformDataFromFirestore,
  saveAccountToFirestore,
  saveCvProfileToFirestore,
  saveDemoLeadToFirestore,
  saveJobApplicationToFirestore,
  saveJobPostingToFirestore,
  saveNotificationToFirestore,
} from './services/firestoreService';
import { EmailStatusNotification, EmailStatusToast } from './components/EmailStatusToast';
import { sendEmailViaEmailJS } from './services/emailJsService';
import { AuthPortalGate, PasswordRecoveryPreview } from './components/AuthPortalGate';
import { CandidateCvEditor } from './components/CandidateCvEditor';
import { CompanyProfileEditor } from './components/CompanyProfileEditor';
import { MasterAuthGate } from './components/MasterAuthGate';
import { PublicLandingPage } from './components/PublicLandingPage';
import { SidebarNav } from './components/SidebarNav';
import { TopHeader } from './components/TopHeader';
import { SocialBrandIcon } from './components/SocialBrandIcon';
import { CORPORATE_CONTACT } from './data/contactInfo';
import { AiEngineSection } from './components/sections/AiEngineSection';
import { CandidateNotificationsSection } from './components/sections/CandidateNotificationsSection';
import { CandidateSearchSection } from './components/sections/CandidateSearchSection';
import { DatabaseErdSection } from './components/sections/DatabaseErdSection';
import { DeliverablesSection } from './components/sections/DeliverablesSection';
import { FinancialModelSection } from './components/sections/FinancialModelSection';
import { MasterAccessSection } from './components/sections/MasterAccessSection';
import { PlatformModulesSection } from './components/sections/PlatformModulesSection';
import { RoadmapKpisSection } from './components/sections/RoadmapKpisSection';
import { TechArchitectureSection } from './components/sections/TechArchitectureSection';
import { UxUiDashboardsSection } from './components/sections/UxUiDashboardsSection';
import {
  evaluateCandidateEligibility,
  getJobMinMatchPercentage,
  MINIMUM_ADVANCE_PERCENTAGE,
  VacanciesPortalSection,
} from './components/sections/VacanciesPortalSection';
import { ValuePropositionSection } from './components/sections/ValuePropositionSection';
import {
  createDefaultCandidateCv,
  INITIAL_ACCOUNTS,
  INITIAL_CANDIDATE_NOTIFICATIONS,
  INITIAL_CV_PROFILES,
  INITIAL_DEMO_LEADS,
  INITIAL_JOB_APPLICATIONS,
  INITIAL_JOB_POSTINGS,
} from './data/accessSeed';
import {
  ApplicationStage,
  AppViewMode,
  CandidateCvData,
  CandidateNotification,
  DemoNotificationEmailRecord,
  DemoRequestLead,
  EmploymentApplicationFormData,
  FollowUpEmailRecord,
  JobApplication,
  JobPosting,
  ProvisionedAccount,
  RejectionEmailRecord,
  SectionId,
} from './types/optimum';

function addDaysIso(baseDateIso: string, days: number): string {
  const base = new Date(`${baseDateIso}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

const STORAGE_ACCOUNTS_KEY = 'optimum_talent_accounts_v1';
const STORAGE_LEADS_KEY = 'optimum_talent_leads_v1';
const STORAGE_CV_KEY = 'optimum_talent_cv_profiles_v1';
const STORAGE_JOBS_KEY = 'optimum_talent_jobs_v1';
const STORAGE_APPLICATIONS_KEY = 'optimum_talent_applications_v1';
const STORAGE_NOTIFICATIONS_KEY = 'optimum_talent_notifications_v1';

export default function App() {
  const [viewMode, setViewMode] = useState<AppViewMode>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#maestro') {
      return 'login-master';
    }
    return 'landing';
  });
  const [loginGeneralRole, setLoginGeneralRole] = useState<'company' | 'candidate'>('company');
  const [currentAccount, setCurrentAccount] = useState<ProvisionedAccount | null>(null);
  const [activeSection, setActiveSection] = useState<SectionId>('accesos');
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const syncedUidRef = useRef<string | null>(null);
  const [emailToast, setEmailToast] = useState<EmailStatusNotification | null>(null);
  const emailToastTimerRef = useRef<number | null>(null);
  const clientRecoveryCodesRef = useRef<
    Map<string, { code: string; expiresAt: number; attempts: number }>
  >(new Map());

  const showEmailToast = (next: Omit<EmailStatusNotification, 'id'>) => {
    const id = Date.now();
    setEmailToast({ ...next, id });
    if (emailToastTimerRef.current !== null) {
      window.clearTimeout(emailToastTimerRef.current);
    }
    emailToastTimerRef.current = window.setTimeout(() => {
      setEmailToast((prev) => (prev?.id === id ? null : prev));
    }, 6500);
  };

  const triggerEmailJsDispatch = async (params: {
    toEmail: string;
    userName: string;
    subject: string;
    message: string;
    alreadyDeliveredExternally?: boolean;
    ccEmail?: string;
  }) => {
    if (params.alreadyDeliveredExternally) {
      showEmailToast({
        type: 'success',
        toEmail: params.toEmail,
        subject: params.subject,
        message: params.subject,
      });
      return;
    }

    try {
      const result = await sendEmailViaEmailJS({
        to_email: params.toEmail,
        user_name: params.userName,
        subject: params.subject,
        message: params.message,
      });

      if (result.ok) {
        showEmailToast({
          type: 'success',
          toEmail: result.toEmail,
          subject: result.subject,
          message: result.subject,
        });
        return;
      }

      try {
        const fallbackRes = await fetch('/api/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            toEmail: params.toEmail,
            subject: params.subject,
            body: params.message,
            ccEmail: params.ccEmail,
          }),
        });
        if (fallbackRes.ok) {
          const fallbackData = (await fallbackRes.json()) as {
            deliveredExternally?: boolean;
          };
          if (fallbackData?.deliveredExternally) {
            showEmailToast({
              type: 'success',
              toEmail: params.toEmail,
              subject: params.subject,
              message: params.subject,
            });
            return;
          }
        }
      } catch {
        // Backend email fallback unavailable (e.g. static deployment)
      }

      showEmailToast({
        type: 'error',
        toEmail: result.toEmail || params.toEmail,
        subject: result.subject,
        message:
          result.error ||
          'No se pudo enviar el correo electrónico automático; la operación principal continuó sin interrupciones.',
      });
    } catch {
      showEmailToast({
        type: 'error',
        toEmail: params.toEmail,
        subject: params.subject,
        message:
          'No se pudo enviar el correo electrónico automático; la operación principal continuó sin interrupciones.',
      });
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        syncedUidRef.current = null;
      }
    });
    return unsubscribe;
  }, []);

  const canSyncFirestore =
    authReady && Boolean(firebaseUser) && Boolean(firebaseUser?.emailVerified);

  const [accounts, setAccounts] = useState<ProvisionedAccount[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACCOUNTS_KEY);
      if (!saved) return INITIAL_ACCOUNTS;
      const parsed: ProvisionedAccount[] = JSON.parse(saved);
      return parsed.map((acc) => {
        if (acc.role === 'master' && acc.email.toLowerCase() === 'maestro@optimumtalent.hn') {
          return { ...acc, email: 'optimuntalent@gmail.com' };
        }
        if (acc.createdBy === 'maestro@optimumtalent.hn') {
          return { ...acc, createdBy: 'optimuntalent@gmail.com' };
        }
        return acc;
      });
    } catch {
      return INITIAL_ACCOUNTS;
    }
  });

  const [demoLeads, setDemoLeads] = useState<DemoRequestLead[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LEADS_KEY);
      return saved ? JSON.parse(saved) : INITIAL_DEMO_LEADS;
    } catch {
      return INITIAL_DEMO_LEADS;
    }
  });

  const [cvProfiles, setCvProfiles] = useState<Record<string, CandidateCvData>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CV_KEY);
      return saved ? JSON.parse(saved) : INITIAL_CV_PROFILES;
    } catch {
      return INITIAL_CV_PROFILES;
    }
  });

  const [jobPostings, setJobPostings] = useState<JobPosting[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_JOBS_KEY);
      return saved ? JSON.parse(saved) : INITIAL_JOB_POSTINGS;
    } catch {
      return INITIAL_JOB_POSTINGS;
    }
  });

  const [jobApplications, setJobApplications] = useState<JobApplication[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_APPLICATIONS_KEY);
      return saved ? JSON.parse(saved) : INITIAL_JOB_APPLICATIONS;
    } catch {
      return INITIAL_JOB_APPLICATIONS;
    }
  });

  const [candidateNotifications, setCandidateNotifications] = useState<CandidateNotification[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_NOTIFICATIONS_KEY);
      return saved ? JSON.parse(saved) : INITIAL_CANDIDATE_NOTIFICATIONS;
    } catch {
      return INITIAL_CANDIDATE_NOTIFICATIONS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      // Ignore storage quota errors
    }
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LEADS_KEY, JSON.stringify(demoLeads));
    } catch {
      // Ignore storage quota errors
    }
  }, [demoLeads]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CV_KEY, JSON.stringify(cvProfiles));
    } catch {
      // Ignore storage quota errors
    }
  }, [cvProfiles]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_JOBS_KEY, JSON.stringify(jobPostings));
    } catch {
      // Ignore storage quota errors
    }
  }, [jobPostings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_APPLICATIONS_KEY, JSON.stringify(jobApplications));
    } catch {
      // Ignore storage quota errors
    }
  }, [jobApplications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOTIFICATIONS_KEY, JSON.stringify(candidateNotifications));
    } catch {
      // Ignore storage quota errors
    }
  }, [candidateNotifications]);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#maestro' && !currentAccount) {
        setViewMode('login-master');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [currentAccount]);

  const handleOpenGeneralLogin = (preselectRole: 'company' | 'candidate' = 'company') => {
    setLoginGeneralRole(preselectRole);
    if (window.location.hash === '#maestro') {
      history.replaceState(null, '', window.location.pathname);
    }
    setViewMode('login-general');
  };

  const handleOpenMasterLogin = () => {
    window.location.hash = 'maestro';
    setViewMode('login-master');
  };

  const syncWorkspaceFromFirestore = async (
    user: User,
    role: ProvisionedAccount['role'],
    accountId: string
  ) => {
    if (!user.emailVerified) return;
    const isMasterEmail =
      (user.email || '').trim().toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();

    if (isMasterEmail && role === 'master') {
      try {
        const firstJobSnap = await getDoc(doc(db, 'jobPostings', 'JOB-101'));
        if (!firstJobSnap.exists()) {
          for (const acc of INITIAL_ACCOUNTS.slice(0, 6)) {
            await saveAccountToFirestore(acc, user.uid);
          }
          for (const job of INITIAL_JOB_POSTINGS.slice(0, 6)) {
            await saveJobPostingToFirestore(job, user.uid);
          }
        }
      } catch {
        // Ignore seed error if offline or partial
      }
    }

    const loaded = await loadPlatformDataFromFirestore({
      firebaseUser: user,
      role,
      accountId,
    });

    if (loaded.accounts.length > 0) {
      setAccounts((prev) => {
        const map = new Map(prev.map((a) => [a.id, a]));
        for (const fsAcc of loaded.accounts) {
          const existing = map.get(fsAcc.id);
          map.set(fsAcc.id, {
            ...fsAcc,
            accessCode: existing?.accessCode || fsAcc.accessCode,
          });
        }
        return Array.from(map.values());
      });
    }
    if (loaded.demoLeads.length > 0) {
      setDemoLeads((prev) => {
        const map = new Map(prev.map((l) => [l.id, l]));
        for (const fsLead of loaded.demoLeads) {
          const existing = map.get(fsLead.id);
          map.set(fsLead.id, { ...existing, ...fsLead });
        }
        return Array.from(map.values());
      });
    }
    if (Object.keys(loaded.cvProfiles).length > 0) {
      setCvProfiles((prev) => ({ ...prev, ...loaded.cvProfiles }));
    }
    if (loaded.jobPostings.length > 0) {
      setJobPostings((prev) => {
        const map = new Map(prev.map((j) => [j.id, j]));
        for (const fsJob of loaded.jobPostings) {
          map.set(fsJob.id, fsJob);
        }
        return Array.from(map.values());
      });
    }
    if (loaded.jobApplications.length > 0) {
      setJobApplications((prev) => {
        const map = new Map(prev.map((a) => [a.id, a]));
        for (const fsApp of loaded.jobApplications) {
          map.set(fsApp.id, fsApp);
        }
        return Array.from(map.values());
      });
    }
    if (loaded.candidateNotifications.length > 0) {
      setCandidateNotifications((prev) => {
        const map = new Map(prev.map((n) => [n.id, n]));
        for (const fsNotif of loaded.candidateNotifications) {
          map.set(fsNotif.id, fsNotif);
        }
        return Array.from(map.values());
      });
    }
    syncedUidRef.current = `${user.uid}:${role}`;
  };

  const dispatchCandidateWelcomeEmail = async (
    account: ProvisionedAccount,
    origin: string,
    actorUidOverride?: string
  ) => {
    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    let subject = 'Confirmación de Alta de Usuario de Candidato — Optimum Talent ATS+';
    let body =
      `Estimado/a ${account.fullName},\n\n` +
      `¡Bienvenido/a a Optimum Talent ATS+! Confirmamos que tu cuenta de candidato ha sido dada de alta exitosamente.\n\n` +
      `Correo electrónico asociado: ${account.email}\n` +
      `Especialidad: ${account.organization}\n` +
      `Ubicación: ${account.city}, ${account.country}\n` +
      `Origen: ${origin}`;
    let toEmail = account.email;
    let deliveredExternally = false;

    try {
      const response = await fetch('/api/candidates/welcome-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName: account.fullName,
          candidateEmail: account.email,
          city: account.city,
          country: account.country,
          specialty: account.organization,
          origin,
        }),
      });
      const data = await response.json();
      if (response.ok && data?.emailRecord) {
        toEmail = String(data.emailRecord.toEmail || account.email);
        subject = String(data.emailRecord.subject || subject);
        body = String(data.emailRecord.body || body);
        deliveredExternally = Boolean(data.deliveredExternally);
      }
    } catch {
      // Fallback to local structured notification record
    }

    const welcomeNotif: CandidateNotification = {
      id: `NOTIF-ALTA-${account.id}-${Date.now()}`,
      candidateAccountId: account.id,
      type: 'alta-candidato',
      title: 'Confirmación de Alta de Usuario de Candidato',
      message: `Se envió correo electrónico de bienvenida y confirmación de alta a ${toEmail}.`,
      createdAt: sentAt,
      read: false,
      channels: {
        platform: true,
        email: {
          sent: true,
          toEmail,
          subject,
          body,
          sentAt,
        },
        whatsapp: {
          sent: false,
          toPhone: '',
          message: '',
          sentAt: '',
        },
      },
    };

    setCandidateNotifications((prev) => [welcomeNotif, ...prev]);
    const effectiveUid = actorUidOverride || firebaseUser?.uid;
    if ((canSyncFirestore || Boolean(actorUidOverride)) && effectiveUid) {
      void saveNotificationToFirestore(welcomeNotif, effectiveUid);
    }

    void triggerEmailJsDispatch({
      toEmail,
      userName: account.fullName,
      subject,
      message: body,
      alreadyDeliveredExternally: deliveredExternally,
    });
  };

  const dispatchCandidateProfileUpdatedEmail = async (params: {
    account: ProvisionedAccount;
    changedSections: string[];
    previousEmail?: string;
    availability?: string;
    city?: string;
  }) => {
    const { account, changedSections, previousEmail, availability, city } = params;
    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    let subject = 'Confirmación de actualización en tu perfil de candidato — Optimum Talent ATS+';
    let body =
      `Estimado/a ${account.fullName},\n\n` +
      `Te confirmamos que se registraron cambios en tu perfil de candidato (${changedSections.join(', ')}) el ${sentAt}.\n\n` +
      `Correo asociado: ${account.email}`;
    let toEmail = account.email;
    let deliveredExternally = false;

    try {
      const response = await fetch('/api/candidates/profile-updated-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName: account.fullName,
          candidateEmail: account.email,
          previousEmail,
          changedSections,
          availability,
          city,
        }),
      });
      const data = await response.json();
      if (response.ok && data?.emailRecord) {
        toEmail = String(data.emailRecord.toEmail || account.email);
        subject = String(data.emailRecord.subject || subject);
        body = String(data.emailRecord.body || body);
        deliveredExternally = Boolean(data.deliveredExternally);
      }
    } catch {
      // Fallback to local structured notification record
    }

    const updateNotif: CandidateNotification = {
      id: `NOTIF-PERF-${account.id}-${Date.now()}`,
      candidateAccountId: account.id,
      type: 'actualizacion-perfil',
      title: 'Confirmación de Cambios en Tu Perfil',
      message: `Se actualizó: ${changedSections.join(', ')}. Correo de confirmación enviado a ${toEmail}.`,
      createdAt: sentAt,
      read: false,
      channels: {
        platform: true,
        email: {
          sent: true,
          toEmail,
          subject,
          body,
          sentAt,
        },
        whatsapp: {
          sent: false,
          toPhone: '',
          message: '',
          sentAt: '',
        },
      },
    };

    setCandidateNotifications((prev) => [updateNotif, ...prev]);
    if (canSyncFirestore && firebaseUser) {
      void saveNotificationToFirestore(updateNotif, firebaseUser.uid);
    }

    void triggerEmailJsDispatch({
      toEmail,
      userName: account.fullName,
      subject,
      message: body,
      alreadyDeliveredExternally: deliveredExternally,
      ccEmail: previousEmail,
    });
  };

  const handleAuthenticated = (account: ProvisionedAccount) => {
    setCurrentAccount(account);
    setActiveSection(account.role === 'master' ? 'accesos' : 'ux-dashboards');
    setViewMode('portal');
  };

  const handleGoogleAuthenticated = async (
    user: User,
    preferredRole: ProvisionedAccount['role']
  ) => {
    const { account, isNewlyCreated } = await ensureUserAndAccountFromGoogleAuth({
      firebaseUser: user,
      preferredRole,
      existingAccounts: accounts,
    });
    setAccounts((prev) => {
      const exists = prev.some((a) => a.id === account.id);
      return exists ? prev.map((a) => (a.id === account.id ? { ...a, ...account } : a)) : [account, ...prev];
    });
    setCurrentAccount(account);
    setActiveSection(account.role === 'master' ? 'accesos' : 'ux-dashboards');
    setViewMode('portal');
    if (isNewlyCreated && account.role === 'candidate') {
      void dispatchCandidateWelcomeEmail(account, 'Registro con Google Sign-In', user.uid);
    }
    await syncWorkspaceFromFirestore(user, account.role, account.id);
  };

  const handleConnectGoogleAuthFromHeader = async () => {
    if (!currentAccount) return;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await handleGoogleAuthenticated(cred.user, currentAccount.role);
    } catch {
      // User closed popup or cancelled
    }
  };

  const handleLogout = () => {
    const wasMaster = currentAccount?.role === 'master';
    setCurrentAccount(null);
    setViewMode(wasMaster ? 'login-master' : 'login-general');
    if (firebaseUser) {
      void signOut(auth).catch(() => {});
    }
  };

  const handleCreateAccount = (
    payload: Omit<ProvisionedAccount, 'id' | 'createdAt' | 'createdBy' | 'status'>
  ) => {
    const newAcc: ProvisionedAccount = {
      ...payload,
      id: `ACC-${payload.role.toUpperCase()}-${Math.floor(300 + Math.random() * 699)}`,
      status: 'Activo',
      createdBy: currentAccount?.email || 'optimuntalent@gmail.com',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setAccounts((prev) => [newAcc, ...prev]);
    if (canSyncFirestore && firebaseUser) {
      void saveAccountToFirestore(newAcc, firebaseUser.uid);
    }
    if (newAcc.role === 'candidate') {
      void dispatchCandidateWelcomeEmail(newAcc, 'Alta habilitada por Usuario Maestro');
    }
    return newAcc;
  };

  const handleRegisterCandidate = (payload: {
    fullName: string;
    email: string;
    accessCode: string;
    city: string;
    country: string;
    specialty?: string;
  }): ProvisionedAccount => {
    const newAcc: ProvisionedAccount = {
      id: `ACC-CAND-${Math.floor(300 + Math.random() * 699)}`,
      role: 'candidate',
      fullName: payload.fullName.trim(),
      organization: payload.specialty?.trim() || 'Perfil Profesional Verificado',
      email: payload.email.trim(),
      accessCode: payload.accessCode.trim(),
      city: payload.city.trim() || 'Tegucigalpa',
      country: payload.country,
      status: 'Activo',
      createdBy: 'Auto-registro Candidato',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setAccounts((prev) => [newAcc, ...prev]);
    if (canSyncFirestore && firebaseUser) {
      void saveAccountToFirestore(newAcc, firebaseUser.uid);
    }
    void dispatchCandidateWelcomeEmail(newAcc, 'Auto-registro en Portal de Candidatos');
    return newAcc;
  };

  const handleUpdateAccount = (
    accountId: string,
    updates: Partial<ProvisionedAccount>
  ) => {
    const target = accounts.find((a) => a.id === accountId);
    setAccounts((prev) =>
      prev.map((a) => (a.id === accountId ? { ...a, ...updates } : a))
    );
    if (canSyncFirestore && firebaseUser && target) {
      void saveAccountToFirestore({ ...target, ...updates }, firebaseUser.uid);
    }
  };

  const handleDeleteAccount = (accountId: string) => {
    if (currentAccount && currentAccount.role !== 'master') return;
    const targetAcc = accounts.find((a) => a.id === accountId && a.role !== 'master');
    if (!targetAcc) return;

    setAccounts((prev) =>
      prev.filter((a) => !(a.id === accountId && a.role !== 'master'))
    );

    if (targetAcc.role === 'candidate') {
      setCvProfiles((prev) => {
        if (!prev[accountId]) return prev;
        const copy = { ...prev };
        delete copy[accountId];
        return copy;
      });
    }

    if (targetAcc.role === 'company') {
      const ownedJobs = jobPostings.filter((j) => j.createdByAccountId === accountId);
      if (ownedJobs.length > 0) {
        setJobPostings((prev) => prev.filter((j) => j.createdByAccountId !== accountId));
        if (canSyncFirestore && firebaseUser) {
          for (const job of ownedJobs) {
            void deleteJobPostingFromFirestore(job.id);
          }
        }
      }

      const linkedLeads = demoLeads.filter((l) => l.linkedAccountId === accountId);
      if (linkedLeads.length > 0) {
        setDemoLeads((prev) =>
          prev.map((l) =>
            l.linkedAccountId === accountId
              ? {
                  ...l,
                  status: 'Pendiente',
                  linkedAccountId: undefined,
                  demoExpiresAt: undefined,
                }
              : l
          )
        );
        if (canSyncFirestore && firebaseUser) {
          for (const lead of linkedLeads) {
            void saveDemoLeadToFirestore(
              {
                ...lead,
                status: 'Pendiente',
                linkedAccountId: undefined,
                demoExpiresAt: undefined,
              },
              firebaseUser.uid
            );
          }
        }
      }
    }

    if (canSyncFirestore && firebaseUser) {
      void deleteAccountFromFirestore(accountId);
    }
  };

  const handleSaveCandidateCv = async (
    updatedCv: CandidateCvData
  ): Promise<{ notifiedEmail: string } | void> => {
    if (!currentAccount) return;
    const prevCv = cvProfiles[currentAccount.id] || createDefaultCandidateCv(currentAccount);
    const previousEmail = currentAccount.email;

    const changedSections: string[] = [];
    if (
      prevCv.general.fullName !== updatedCv.general.fullName ||
      prevCv.general.nationalId !== updatedCv.general.nationalId ||
      prevCv.general.birthDate !== updatedCv.general.birthDate ||
      prevCv.general.city !== updatedCv.general.city ||
      prevCv.general.email !== updatedCv.general.email ||
      prevCv.general.phone !== updatedCv.general.phone
    ) {
      changedSections.push('Datos generales');
    }
    if (prevCv.general.photoUrl !== updatedCv.general.photoUrl) {
      changedSections.push('Fotografía de perfil');
    }
    if (prevCv.general.availability !== updatedCv.general.availability) {
      changedSections.push('Disponibilidad laboral');
    }
    if (JSON.stringify(prevCv.experiences) !== JSON.stringify(updatedCv.experiences)) {
      changedSections.push('Experiencia laboral');
    }
    if (JSON.stringify(prevCv.education) !== JSON.stringify(updatedCv.education)) {
      changedSections.push('Formación académica');
    }
    if (JSON.stringify(prevCv.technicalSkills) !== JSON.stringify(updatedCv.technicalSkills)) {
      changedSections.push('Conocimientos técnicos');
    }
    if (JSON.stringify(prevCv.references) !== JSON.stringify(updatedCv.references)) {
      changedSections.push('Referencias laborales');
    }
    if (changedSections.length === 0) {
      changedSections.push('Revisión y confirmación de perfil');
    }

    setCvProfiles((prev) => ({
      ...prev,
      [currentAccount.id]: updatedCv,
    }));

    const nextName = updatedCv.general.fullName.trim() || currentAccount.fullName;
    const nextCity = updatedCv.general.city.trim() || currentAccount.city;
    const nextEmailCandidate = updatedCv.general.email.trim();
    const emailConflict = accounts.some(
      (a) =>
        a.id !== currentAccount.id &&
        a.email.toLowerCase() === nextEmailCandidate.toLowerCase()
    );
    const nextEmail =
      nextEmailCandidate.includes('@') && !emailConflict
        ? nextEmailCandidate
        : currentAccount.email;

    const updatedAccount: ProvisionedAccount = {
      ...currentAccount,
      fullName: nextName,
      city: nextCity,
      email: nextEmail,
    };
    setCurrentAccount(updatedAccount);
    setAccounts((prev) =>
      prev.map((a) => (a.id === currentAccount.id ? updatedAccount : a))
    );
    if (canSyncFirestore && firebaseUser) {
      void saveCvProfileToFirestore(currentAccount.id, firebaseUser.uid, updatedCv);
      void saveAccountToFirestore(updatedAccount, firebaseUser.uid);
    }

    await dispatchCandidateProfileUpdatedEmail({
      account: updatedAccount,
      changedSections,
      previousEmail,
      availability: updatedCv.general.availability,
      city: updatedAccount.city,
    });

    return { notifiedEmail: updatedAccount.email };
  };

  const handleCandidateChangePassword = async (
    newPassword: string
  ): Promise<{ notifiedEmail?: string; error?: string }> => {
    if (!currentAccount || currentAccount.role !== 'candidate') {
      return { error: 'No hay una sesión de candidato activa.' };
    }
    const cleanPass = newPassword.trim();
    if (cleanPass.length < 6) {
      return { error: 'La contraseña debe tener al menos 6 caracteres.' };
    }

    const updatedAccount: ProvisionedAccount = {
      ...currentAccount,
      accessCode: cleanPass,
    };
    setCurrentAccount(updatedAccount);
    setAccounts((prev) =>
      prev.map((a) => (a.id === currentAccount.id ? updatedAccount : a))
    );

    const activeCv = cvProfiles[currentAccount.id];
    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    let subject = 'Confirmación de actualización de contraseña — Optimum Talent ATS+';
    let body =
      `Estimado/a ${updatedAccount.fullName},\n\n` +
      `Te confirmamos que tu contraseña de acceso fue actualizada desde tu perfil el ${sentAt}.`;
    let deliveredExternally = false;

    try {
      const response = await fetch('/api/candidates/profile-updated-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName: updatedAccount.fullName,
          candidateEmail: updatedAccount.email,
          changedSections: ['Contraseña de acceso de la cuenta'],
          availability: activeCv?.general.availability,
          city: updatedAccount.city,
        }),
      });
      const data = await response.json();
      if (response.ok && data?.emailRecord) {
        subject = String(data.emailRecord.subject || subject);
        body = String(data.emailRecord.body || body);
        deliveredExternally = Boolean(data.deliveredExternally);
      }
    } catch {
      // Local fallback
    }

    const secNotif: CandidateNotification = {
      id: `NOTIF-SEC-${updatedAccount.id}-${Date.now()}`,
      candidateAccountId: updatedAccount.id,
      type: 'recuperacion-contrasena',
      title: 'Contraseña de Acceso Actualizada',
      message: `Se actualizó tu clave de acceso desde el perfil y se envió correo de confirmación a ${updatedAccount.email}.`,
      createdAt: sentAt,
      read: false,
      channels: {
        platform: true,
        email: {
          sent: true,
          toEmail: updatedAccount.email,
          subject,
          body,
          sentAt,
        },
        whatsapp: {
          sent: false,
          toPhone: '',
          message: '',
          sentAt: '',
        },
      },
    };

    setCandidateNotifications((prev) => [secNotif, ...prev]);
    if (canSyncFirestore && firebaseUser) {
      void saveNotificationToFirestore(secNotif, firebaseUser.uid);
    }

    void triggerEmailJsDispatch({
      toEmail: updatedAccount.email,
      userName: updatedAccount.fullName,
      subject,
      message: body,
      alreadyDeliveredExternally: deliveredExternally,
    });

    return { notifiedEmail: updatedAccount.email };
  };

  const handleRequestPasswordRecovery = async (payload: {
    email: string;
    role: 'company' | 'candidate';
  }): Promise<{
    ok: boolean;
    error?: string;
    deliveredExternally?: boolean;
    sandboxPreview?: PasswordRecoveryPreview;
  }> => {
    const cleanEmail = payload.email.trim().toLowerCase();
    const match = accounts.find(
      (a) => a.role === payload.role && a.email.toLowerCase() === cleanEmail
    );
    if (!match) {
      return {
        ok: false,
        error: `No encontramos una cuenta activa de ${
          payload.role === 'company' ? 'Empresa' : 'Candidato'
        } asociada a ${payload.email.trim()}.`,
      };
    }
    if (match.status === 'Suspendido') {
      return {
        ok: false,
        error: 'Esta cuenta se encuentra suspendida. Contacta al administrador maestro.',
      };
    }

    try {
      const response = await fetch('/api/auth/password-recovery/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: match.email,
          fullName: match.fullName,
          role: payload.role,
        }),
      });
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        if (!response.ok) {
          return {
            ok: false,
            error: data?.error || 'No se pudo generar el código de recuperación.',
          };
        }
        const sandboxPreview = data.sandboxPreview as PasswordRecoveryPreview | undefined;
        const deliveredExternally = Boolean(data.deliveredExternally);
        if (sandboxPreview) {
          void triggerEmailJsDispatch({
            toEmail: sandboxPreview.toEmail,
            userName: match.fullName,
            subject: sandboxPreview.subject,
            message: sandboxPreview.body,
            alreadyDeliveredExternally: deliveredExternally,
          });
        } else if (deliveredExternally) {
          void triggerEmailJsDispatch({
            toEmail: match.email,
            userName: match.fullName,
            subject: 'Código de recuperación de contraseña — Optimum Talent ATS+',
            message: `Se envió tu código de recuperación a ${match.email}.`,
            alreadyDeliveredExternally: true,
          });
        }
        return {
          ok: true,
          deliveredExternally,
          sandboxPreview,
        };
      }
    } catch {
      // Backend recovery endpoint unavailable (static hosting); continue with client fallback
    }

    const randomBuf = new Uint32Array(1);
    window.crypto.getRandomValues(randomBuf);
    const code = String(100000 + (randomBuf[0] % 900000));
    clientRecoveryCodesRef.current.set(`${payload.role}:${cleanEmail}`, {
      code,
      expiresAt: Date.now() + 15 * 60 * 1000,
      attempts: 0,
    });

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const subject = 'Código de recuperación de contraseña — Optimum Talent ATS+';
    const body =
      `Hola ${match.fullName},\n\n` +
      `Recibimos una solicitud para recuperar la contraseña de acceso de tu cuenta (${payload.role === 'company' ? 'Portal Empresas' : 'Portal Candidatos'}) asociada a ${match.email}.\n\n` +
      `Tu código de verificación de 6 dígitos es: ${code}\n` +
      `Este código expira en 15 minutos.\n\n` +
      `Portal de acceso Optimum Talent ATS+: https://optimum-talent-ats.netlify.app/\n\n` +
      `Atentamente,\nSeguridad de Acceso · Optimum Talent ATS+`;

    const sandboxPreview: PasswordRecoveryPreview = {
      toEmail: match.email,
      subject,
      body,
      sentAt,
    };

    void triggerEmailJsDispatch({
      toEmail: match.email,
      userName: match.fullName,
      subject,
      message: body,
    });

    return {
      ok: true,
      deliveredExternally: false,
      sandboxPreview,
    };
  };

  const handleVerifyPasswordRecovery = async (payload: {
    email: string;
    role: 'company' | 'candidate';
    code: string;
    newPassword: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const cleanEmail = payload.email.trim().toLowerCase();
    const match = accounts.find(
      (a) => a.role === payload.role && a.email.toLowerCase() === cleanEmail
    );
    if (!match) {
      return {
        ok: false,
        error: 'No se encontró la cuenta asociada a ese correo electrónico.',
      };
    }

    const cleanCode = payload.code.trim();
    const cleanPass = payload.newPassword.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return {
        ok: false,
        error: 'El código de verificación debe tener exactamente 6 dígitos.',
      };
    }
    if (cleanPass.length < 6 || cleanPass.length > 128) {
      return {
        ok: false,
        error: 'La nueva contraseña debe tener entre 6 y 128 caracteres.',
      };
    }

    let emailRecordFromServer:
      | { toEmail?: string; subject?: string; body?: string; sentAt?: string }
      | undefined;
    let deliveredExternally = false;
    let verifiedOnServer = false;

    try {
      const response = await fetch('/api/auth/password-recovery/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: match.email,
          role: payload.role,
          code: cleanCode,
          newPassword: cleanPass,
          fullName: match.fullName,
        }),
      });
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        if (!response.ok) {
          return {
            ok: false,
            error: data?.error || 'Código inválido o expirado.',
          };
        }
        verifiedOnServer = true;
        deliveredExternally = Boolean(data?.deliveredExternally);
        emailRecordFromServer = data?.emailRecord;
      }
    } catch {
      // Backend verify endpoint unavailable; try local fallback code store
    }

    if (!verifiedOnServer) {
      const tokenKey = `${payload.role}:${cleanEmail}`;
      const stored = clientRecoveryCodesRef.current.get(tokenKey);
      if (!stored) {
        return {
          ok: false,
          error:
            'No hay una solicitud de recuperación activa para este correo. Solicita un nuevo código.',
        };
      }
      if (Date.now() > stored.expiresAt) {
        clientRecoveryCodesRef.current.delete(tokenKey);
        return {
          ok: false,
          error: 'El código de recuperación expiró. Solicita un nuevo código.',
        };
      }
      if (stored.attempts >= 5) {
        clientRecoveryCodesRef.current.delete(tokenKey);
        return {
          ok: false,
          error: 'Se superó el número máximo de intentos. Solicita un nuevo código.',
        };
      }
      if (stored.code !== cleanCode) {
        stored.attempts += 1;
        clientRecoveryCodesRef.current.set(tokenKey, stored);
        return {
          ok: false,
          error: `Código incorrecto. Te quedan ${Math.max(0, 5 - stored.attempts)} intento(s).`,
        };
      }
      clientRecoveryCodesRef.current.delete(tokenKey);
    }

    const updatedAccount: ProvisionedAccount = { ...match, accessCode: cleanPass };
    setAccounts((prev) =>
      prev.map((a) => (a.id === match.id ? updatedAccount : a))
    );
    if (canSyncFirestore && firebaseUser) {
      void saveAccountToFirestore(updatedAccount, firebaseUser.uid);
    }

    const sentAt =
      emailRecordFromServer?.sentAt || new Date().toISOString().replace('T', ' ').slice(0, 16);
    const confirmSubject =
      emailRecordFromServer?.subject ||
      'Confirmación: Tu contraseña ha sido restablecida — Optimum Talent ATS+';
    const confirmBody =
      emailRecordFromServer?.body ||
      `Hola ${match.fullName}, te confirmamos que la contraseña de tu cuenta asociada a ${match.email} fue restablecida correctamente.`;

    if (match.role === 'candidate') {
      const recNotif: CandidateNotification = {
        id: `NOTIF-REC-${match.id}-${Date.now()}`,
        candidateAccountId: match.id,
        type: 'recuperacion-contrasena',
        title: 'Contraseña Restablecida Mediante Recuperación',
        message: `Tu contraseña de acceso fue restablecida y se envió confirmación a ${match.email}.`,
        createdAt: sentAt,
        read: false,
        channels: {
          platform: true,
          email: {
            sent: true,
            toEmail: match.email,
            subject: confirmSubject,
            body: confirmBody,
            sentAt,
          },
          whatsapp: {
            sent: false,
            toPhone: '',
            message: '',
            sentAt: '',
          },
        },
      };
      setCandidateNotifications((prev) => [recNotif, ...prev]);
      if (canSyncFirestore && firebaseUser) {
        void saveNotificationToFirestore(recNotif, firebaseUser.uid);
      }
    }

    void triggerEmailJsDispatch({
      toEmail: match.email,
      userName: match.fullName,
      subject: confirmSubject,
      message: confirmBody,
      alreadyDeliveredExternally: deliveredExternally,
    });

    return { ok: true };
  };

  const handleUpdateCompanyProfile = (updates: {
    fullName: string;
    organization: string;
    city: string;
    country: string;
    logoUrl?: string;
    newAccessCode?: string;
  }) => {
    if (!currentAccount || currentAccount.role !== 'company') return;
    const prevOrg = currentAccount.organization;
    const updatedAccount: ProvisionedAccount = {
      ...currentAccount,
      fullName: updates.fullName,
      organization: updates.organization,
      city: updates.city,
      country: updates.country,
      logoUrl: updates.logoUrl,
      accessCode: updates.newAccessCode ? updates.newAccessCode : currentAccount.accessCode,
    };
    setCurrentAccount(updatedAccount);
    setAccounts((prev) =>
      prev.map((a) => (a.id === currentAccount.id ? updatedAccount : a))
    );
    if (canSyncFirestore && firebaseUser) {
      void saveAccountToFirestore(updatedAccount, firebaseUser.uid);
    }

    if (prevOrg.toLowerCase() !== updates.organization.toLowerCase()) {
      setJobPostings((prev) =>
        prev.map((j) =>
          j.createdByAccountId === currentAccount.id ||
          j.companyName.toLowerCase() === prevOrg.toLowerCase()
            ? { ...j, companyName: updates.organization }
            : j
        )
      );
      setJobApplications((prev) =>
        prev.map((app) =>
          app.companyName.toLowerCase() === prevOrg.toLowerCase()
            ? { ...app, companyName: updates.organization }
            : app
        )
      );
    }
  };

  const handleToggleAccountStatus = (accountId: string) => {
    const target = accounts.find((a) => a.id === accountId);
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === accountId
          ? { ...a, status: a.status === 'Activo' ? 'Suspendido' : 'Activo' }
          : a
      )
    );
    if (canSyncFirestore && firebaseUser && target) {
      void saveAccountToFirestore(
        { ...target, status: target.status === 'Activo' ? 'Suspendido' : 'Activo' },
        firebaseUser.uid
      );
    }
  };

  const handleSubmitDemoLead = async (
    lead: Omit<DemoRequestLead, 'id' | 'status' | 'submittedAt'>
  ): Promise<DemoRequestLead> => {
    const masterAcc = accounts.find((a) => a.role === 'master');
    const associatedMasterEmail = masterAcc?.email || 'optimuntalent@gmail.com';
    const submittedAt = new Date().toISOString().slice(0, 10);
    let emailRecord: DemoNotificationEmailRecord;
    let deliveredExternally = false;

    try {
      const response = await fetch('/api/demos/request-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName: lead.contactName,
          companyName: lead.companyName,
          email: lead.email,
          whatsapp: lead.whatsapp,
          country: lead.country,
          planInterest: lead.planInterest,
          source:
            lead.source === 'Portal Empresas'
              ? 'Portal General — Solicitud Empresarial'
              : 'Botón Solicitar Demostración (Landing Page)',
          associatedMasterEmail,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.emailRecord) {
        throw new Error(data?.error || 'Error al enviar correo de solicitud');
      }
      emailRecord = data.emailRecord as DemoNotificationEmailRecord;
      deliveredExternally = Boolean(data.deliveredExternally);
    } catch {
      emailRecord = {
        id: `DEMO-REQ-${Date.now()}`,
        toEmail: associatedMasterEmail,
        ccEmail: lead.email,
        subject: `Nueva Solicitud de Demostración (5 días): ${lead.companyName} — ${lead.contactName}`,
        body:
          `Se registró la solicitud de ${lead.contactName} (${lead.companyName}) en la plataforma.\n` +
          `Correo: ${lead.email} · WhatsApp: ${lead.whatsapp} · País: ${lead.country} · Interés: ${lead.planInterest}`,
        sentAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        type: 'solicitud-demo',
      };
    }

    const newLead: DemoRequestLead = {
      ...lead,
      id: `LEAD-${Math.floor(100 + Math.random() * 899)}`,
      status: 'Pendiente',
      submittedAt,
      notificationEmail: emailRecord,
    };
    setDemoLeads((prev) => [newLead, ...prev]);
    if (canSyncFirestore && firebaseUser) {
      void saveDemoLeadToFirestore(newLead, firebaseUser.uid);
    }

    void triggerEmailJsDispatch({
      toEmail: lead.email,
      userName: lead.contactName,
      subject: `Confirmación de Solicitud de Demostración — ${lead.companyName} | Optimum Talent ATS+`,
      message:
        `Estimado/a ${lead.contactName} (${lead.companyName}),\n\n` +
        `Hemos recibido tu solicitud de demostración (${lead.planInterest}) en Optimum Talent ATS+.\n` +
        `Nuestro equipo revisará tus datos (WhatsApp: ${lead.whatsapp}, País: ${lead.country}) y habilitará tus credenciales a la brevedad.\n\n` +
        `Enlace a la plataforma: https://optimum-talent-ats.netlify.app/\n\n` +
        `Atentamente,\nOptimum Talent ATS+`,
      alreadyDeliveredExternally: deliveredExternally,
      ccEmail: associatedMasterEmail,
    });

    return newLead;
  };

  const handleCreateCompanyDemo5Days = async (payload: {
    fullName: string;
    organization: string;
    email: string;
    accessCode: string;
    city: string;
    country: string;
    planTier: 'Básico' | 'Profesional' | 'Enterprise';
  }): Promise<{ account: ProvisionedAccount; emailRecord: DemoNotificationEmailRecord }> => {
    const today = new Date().toISOString().slice(0, 10);
    const expiresAt = addDaysIso(today, 5);
    const masterEmail = currentAccount?.email || 'optimuntalent@gmail.com';
    let emailRecord: DemoNotificationEmailRecord;
    let deliveredExternally = false;

    try {
      const response = await fetch('/api/demos/activate-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName: payload.fullName,
          companyName: payload.organization,
          clientEmail: payload.email,
          accessCode: payload.accessCode,
          planTier: `Plan ${payload.planTier}`,
          demoStartedAt: today,
          demoExpiresAt: expiresAt,
          associatedMasterEmail: masterEmail,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.emailRecord) {
        throw new Error(data?.error || 'Error enviando correo de demo 5 días');
      }
      emailRecord = data.emailRecord as DemoNotificationEmailRecord;
      deliveredExternally = Boolean(data.deliveredExternally);
    } catch {
      emailRecord = {
        id: `DEMO-ACT-${Date.now()}`,
        toEmail: payload.email,
        ccEmail: masterEmail,
        subject: `Acceso Habilitado: Demostración de 5 días Optimum Talent ATS+ (${payload.organization})`,
        body:
          `Estimado/a ${payload.fullName} (${payload.organization}),\n\n` +
          `Tu cuenta demo de 5 días está activa del ${today} al ${expiresAt}.\n` +
          `Correo: ${payload.email} | Clave: ${payload.accessCode}`,
        sentAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        type: 'activacion-demo-5d',
      };
    }

    const demoAcc: ProvisionedAccount = {
      id: `ACC-DEMO-${Math.floor(300 + Math.random() * 699)}`,
      role: 'company',
      fullName: payload.fullName.trim(),
      organization: payload.organization.trim(),
      email: payload.email.trim(),
      accessCode: payload.accessCode.trim(),
      city: payload.city.trim() || 'San Pedro Sula',
      country: payload.country,
      planTier: payload.planTier,
      status: 'Activo',
      createdBy: masterEmail,
      createdAt: today,
      isDemo: true,
      demoDurationDays: 5,
      demoStartedAt: today,
      demoExpiresAt: expiresAt,
      demoEmailRecord: emailRecord,
    };
    setAccounts((prev) => [demoAcc, ...prev]);
    if (canSyncFirestore && firebaseUser) {
      void saveAccountToFirestore(demoAcc, firebaseUser.uid);
    }

    void triggerEmailJsDispatch({
      toEmail: emailRecord.toEmail,
      userName: payload.fullName.trim(),
      subject: emailRecord.subject,
      message: emailRecord.body,
      alreadyDeliveredExternally: deliveredExternally,
      ccEmail: emailRecord.ccEmail,
    });

    return { account: demoAcc, emailRecord };
  };

  const handleConvertLeadToDemo5Days = async (
    lead: DemoRequestLead
  ): Promise<{ account: ProvisionedAccount; emailRecord: DemoNotificationEmailRecord }> => {
    const tierMap: Record<DemoRequestLead['planInterest'], 'Básico' | 'Profesional' | 'Enterprise'> = {
      'Plan Básico': 'Básico',
      'Plan Profesional': 'Profesional',
      'Plan Enterprise': 'Enterprise',
    };
    const existing = accounts.find(
      (a) => a.email.toLowerCase() === lead.email.toLowerCase()
    );
    const today = new Date().toISOString().slice(0, 10);
    const expiresAt = addDaysIso(today, 5);

    if (existing) {
      const updatedExisting: ProvisionedAccount = {
        ...existing,
        status: 'Activo',
        isDemo: true,
        demoDurationDays: 5,
        demoStartedAt: today,
        demoExpiresAt: expiresAt,
      };
      setAccounts((prev) => prev.map((a) => (a.id === existing.id ? updatedExisting : a)));
      const updatedLead: DemoRequestLead = {
        ...lead,
        status: 'Demo 5 Días Activa',
        linkedAccountId: existing.id,
        demoExpiresAt: expiresAt,
      };
      setDemoLeads((prev) =>
        prev.map((l) => (l.id === lead.id ? updatedLead : l))
      );
      if (canSyncFirestore && firebaseUser) {
        void saveAccountToFirestore(updatedExisting, firebaseUser.uid);
        void saveDemoLeadToFirestore(updatedLead, firebaseUser.uid);
      }
      const fallbackRec: DemoNotificationEmailRecord = existing.demoEmailRecord || {
        id: `DEMO-ACT-${Date.now()}`,
        toEmail: existing.email,
        ccEmail: currentAccount?.email || 'optimuntalent@gmail.com',
        subject: `Acceso Habilitado: Demostración de 5 días Optimum Talent ATS+ (${existing.organization})`,
        body: `Demo de 5 días habilitada hasta ${expiresAt}. Correo: ${existing.email} | Clave: ${existing.accessCode}`,
        sentAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        type: 'activacion-demo-5d',
      };
      return { account: updatedExisting, emailRecord: fallbackRec };
    }

    const result = await handleCreateCompanyDemo5Days({
      fullName: lead.contactName,
      organization: lead.companyName,
      email: lead.email,
      accessCode: `DEMO5-${Math.floor(1000 + Math.random() * 8999)}`,
      city: lead.country === 'Honduras' ? 'San Pedro Sula' : 'Ciudad Principal',
      country: lead.country,
      planTier: tierMap[lead.planInterest],
    });

    const updatedLead: DemoRequestLead = {
      ...lead,
      status: 'Demo 5 Días Activa',
      linkedAccountId: result.account.id,
      demoExpiresAt: result.account.demoExpiresAt,
    };
    setDemoLeads((prev) =>
      prev.map((l) => (l.id === lead.id ? updatedLead : l))
    );
    if (canSyncFirestore && firebaseUser) {
      void saveDemoLeadToFirestore(updatedLead, firebaseUser.uid);
    }
    return result;
  };

  const handleExtendCompanyDemo5Days = (accountId: string): string => {
    const today = new Date().toISOString().slice(0, 10);
    let newExpiry = addDaysIso(today, 5);
    const targetAcc = accounts.find((a) => a.id === accountId);
    let updatedAcc: ProvisionedAccount | undefined;
    if (targetAcc) {
      const base =
        targetAcc.demoExpiresAt && targetAcc.demoExpiresAt > today
          ? targetAcc.demoExpiresAt
          : today;
      newExpiry = addDaysIso(base, 5);
      updatedAcc = {
        ...targetAcc,
        status: 'Activo',
        isDemo: true,
        demoDurationDays: (targetAcc.demoDurationDays || 5) + 5,
        demoExpiresAt: newExpiry,
      };
    }
    setAccounts((prev) =>
      prev.map((a) => (a.id === accountId && updatedAcc ? updatedAcc : a))
    );
    const linkedLeads = demoLeads.filter((l) => l.linkedAccountId === accountId);
    setDemoLeads((prev) =>
      prev.map((l) =>
        l.linkedAccountId === accountId ? { ...l, demoExpiresAt: newExpiry } : l
      )
    );
    if (canSyncFirestore && firebaseUser) {
      if (updatedAcc) {
        void saveAccountToFirestore(updatedAcc, firebaseUser.uid);
      }
      for (const l of linkedLeads) {
        void saveDemoLeadToFirestore({ ...l, demoExpiresAt: newExpiry }, firebaseUser.uid);
      }
    }
    return newExpiry;
  };

  const handleConvertDemoToFullPlan = (accountId: string) => {
    const targetAcc = accounts.find((a) => a.id === accountId);
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === accountId
          ? { ...a, isDemo: false, demoExpiresAt: undefined, status: 'Activo' }
          : a
      )
    );
    const linkedLeads = demoLeads.filter((l) => l.linkedAccountId === accountId);
    setDemoLeads((prev) =>
      prev.map((l) =>
        l.linkedAccountId === accountId ? { ...l, status: 'Perfil Creado' } : l
      )
    );
    if (canSyncFirestore && firebaseUser) {
      if (targetAcc) {
        void saveAccountToFirestore(
          { ...targetAcc, isDemo: false, demoExpiresAt: undefined, status: 'Activo' },
          firebaseUser.uid
        );
      }
      for (const l of linkedLeads) {
        void saveDemoLeadToFirestore({ ...l, status: 'Perfil Creado' }, firebaseUser.uid);
      }
    }
  };

  const handleConvertLeadToCompany = (lead: DemoRequestLead) => {
    const tierMap: Record<DemoRequestLead['planInterest'], 'Básico' | 'Profesional' | 'Enterprise'> = {
      'Plan Básico': 'Básico',
      'Plan Profesional': 'Profesional',
      'Plan Enterprise': 'Enterprise',
    };
    const existingAcc = accounts.find(
      (a) => a.email.toLowerCase() === lead.email.toLowerCase()
    );
    if (!existingAcc) {
      handleCreateAccount({
        role: 'company',
        fullName: lead.contactName,
        organization: lead.companyName,
        email: lead.email,
        accessCode: `EMP-${Math.floor(1000 + Math.random() * 8999)}`,
        city: lead.country === 'Honduras' ? 'Tegucigalpa' : 'Ciudad Principal',
        country: lead.country,
        planTier: tierMap[lead.planInterest],
      });
    } else {
      const updatedExisting: ProvisionedAccount = {
        ...existingAcc,
        isDemo: false,
        demoExpiresAt: undefined,
        status: 'Activo',
      };
      setAccounts((prev) =>
        prev.map((a) => (a.id === existingAcc.id ? updatedExisting : a))
      );
      if (canSyncFirestore && firebaseUser) {
        void saveAccountToFirestore(updatedExisting, firebaseUser.uid);
      }
    }
    setDemoLeads((prev) =>
      prev.map((l) => (l.id === lead.id ? { ...l, status: 'Perfil Creado' } : l))
    );
    if (canSyncFirestore && firebaseUser) {
      void saveDemoLeadToFirestore(
        { ...lead, status: 'Perfil Creado' },
        firebaseUser.uid
      );
    }
  };

  const notifyCandidatesOfPublishedJob = (job: JobPosting) => {
    const activeCandidates = accounts.filter(
      (a) => a.role === 'candidate' && a.status === 'Activo'
    );
    if (activeCandidates.length === 0) return;

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const createdAlerts: CandidateNotification[] = activeCandidates.map((cand) => {
      const candPhone = cvProfiles[cand.id]?.general.phone?.trim() || 'WhatsApp registrado en perfil';
      return {
        id: `NOTIF-JOB-${job.id}-${cand.id}-${Date.now()}`,
        candidateAccountId: cand.id,
        type: 'nueva-vacante',
        title: `Nueva plaza vacante publicada: ${job.title}`,
        message: `${job.companyName} abrió la plaza "${job.title}" en ${job.city}, ${job.country} (${job.modality} · ${job.salaryRange}). Ya puedes evaluarte y postular desde tu perfil.`,
        createdAt: sentAt,
        read: false,
        jobId: job.id,
        jobTitle: job.title,
        companyName: job.companyName,
        channels: {
          platform: true,
          email: {
            sent: true,
            toEmail: cand.email,
            subject: `Nueva oportunidad laboral disponible: ${job.title} — ${job.companyName}`,
            body: `Hola ${cand.fullName},\n\nSe ha publicado una nueva plaza en Optimum Talent ATS+: "${job.title}" en ${job.companyName} (${job.city}, ${job.modality}).\n\nIngresa a tu sección de Notificaciones o Portal de Vacantes para revisar los requisitos y postularte.\n\nEquipo Optimum Talent ATS+`,
            sentAt,
          },
          whatsapp: {
            sent: true,
            toPhone: candPhone,
            message: `Hola ${cand.fullName} 👋, nueva plaza en *Optimum Talent ATS+*: *${job.title}* en *${job.companyName}* (${job.city}). Revisa si cumples con los requisitos y postúlate desde tu portal.`,
            sentAt,
          },
        },
      };
    });

    setCandidateNotifications((prev) => [...createdAlerts, ...prev]);
    if (canSyncFirestore && firebaseUser) {
      for (const alert of createdAlerts) {
        void saveNotificationToFirestore(alert, firebaseUser.uid);
      }
    }
  };

  const handleCreateJob = (
    payload: Omit<
      JobPosting,
      'id' | 'createdAt' | 'status' | 'createdByRole' | 'createdByAccountId' | 'createdByEmail'
    >
  ): JobPosting => {
    const isMasterCreator = currentAccount?.role === 'master';
    const today = new Date().toISOString().slice(0, 10);
    const newJob: JobPosting = {
      ...payload,
      id: `JOB-${Math.floor(200 + Math.random() * 799)}`,
      status: isMasterCreator ? 'Publicada' : 'Pendiente de Aprobación',
      createdByRole: currentAccount?.role || 'company',
      createdByAccountId: currentAccount?.id || '',
      createdByEmail: currentAccount?.email || '',
      createdAt: today,
      approvedAt: isMasterCreator ? today : undefined,
      approvedBy: isMasterCreator ? currentAccount?.email : undefined,
    };
    setJobPostings((prev) => [newJob, ...prev]);
    if (canSyncFirestore && firebaseUser) {
      void saveJobPostingToFirestore(newJob, firebaseUser.uid);
    }
    if (newJob.status === 'Publicada') {
      notifyCandidatesOfPublishedJob(newJob);
    }
    return newJob;
  };

  const handleUpdateJob = (jobId: string, updates: Partial<JobPosting>) => {
    const target = jobPostings.find((j) => j.id === jobId);
    setJobPostings((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, ...updates } : j))
    );
    if (canSyncFirestore && firebaseUser && target) {
      void saveJobPostingToFirestore({ ...target, ...updates }, firebaseUser.uid);
    }
  };

  const handleApproveJob = (jobId: string) => {
    const today = new Date().toISOString().slice(0, 10);
    const targetJob = jobPostings.find((j) => j.id === jobId);
    const approvedJob: JobPosting | undefined = targetJob
      ? {
          ...targetJob,
          status: 'Publicada',
          approvedAt: today,
          approvedBy: currentAccount?.email || 'optimuntalent@gmail.com',
        }
      : undefined;

    setJobPostings((prev) =>
      prev.map((j) => (j.id === jobId && approvedJob ? approvedJob : j))
    );

    if (canSyncFirestore && firebaseUser && approvedJob) {
      void saveJobPostingToFirestore(approvedJob, firebaseUser.uid);
    }

    if (approvedJob) {
      notifyCandidatesOfPublishedJob(approvedJob);
    }
  };

  const handleRejectJob = (jobId: string) => {
    const target = jobPostings.find((j) => j.id === jobId);
    setJobPostings((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, status: 'Rechazada' } : j))
    );
    if (canSyncFirestore && firebaseUser && target) {
      void saveJobPostingToFirestore(
        { ...target, status: 'Rechazada' },
        firebaseUser.uid
      );
    }
  };

  const handleToggleCloseJob = (jobId: string) => {
    const target = jobPostings.find((j) => j.id === jobId);
    const nextStatus = target?.status === 'Publicada' ? 'Cerrada' : 'Publicada';
    setJobPostings((prev) =>
      prev.map((j) =>
        j.id === jobId
          ? { ...j, status: j.status === 'Publicada' ? 'Cerrada' : 'Publicada' }
          : j
      )
    );
    if (canSyncFirestore && firebaseUser && target) {
      void saveJobPostingToFirestore(
        { ...target, status: nextStatus },
        firebaseUser.uid
      );
    }
  };

  const handleDeleteJob = (jobId: string) => {
    setJobPostings((prev) => prev.filter((j) => j.id !== jobId));
    setJobApplications((prev) => prev.filter((a) => a.jobId !== jobId));
    if (canSyncFirestore && firebaseUser) {
      void deleteJobPostingFromFirestore(jobId);
    }
  };

  const resolveCandidateCv = (
    accountId: string,
    fallbackName: string,
    fallbackEmail: string,
    fallbackCity: string
  ): CandidateCvData => {
    if (cvProfiles[accountId]) return cvProfiles[accountId];
    const matchedAcc = accounts.find((a) => a.id === accountId);
    if (matchedAcc) return createDefaultCandidateCv(matchedAcc);
    return createDefaultCandidateCv({
      id: accountId,
      role: 'candidate',
      fullName: fallbackName,
      organization: 'Candidato Independiente',
      email: fallbackEmail,
      accessCode: '',
      city: fallbackCity,
      country: 'Honduras',
      planTier: 'Básico',
      status: 'Activo',
      createdAt: new Date().toISOString().slice(0, 10),
      createdBy: 'portal',
    });
  };

  const sendProgrammedRejectionEmail = async (
    target: {
      candidateName: string;
      candidateEmail: string;
      jobTitle: string;
      companyName: string;
    },
    sentBy: string,
    options?: { matchPercentage?: number; minMatchPercentage?: number; autoRejected?: boolean }
  ): Promise<RejectionEmailRecord> => {
    const requiredThreshold =
      typeof options?.minMatchPercentage === 'number'
        ? options.minMatchPercentage
        : MINIMUM_ADVANCE_PERCENTAGE;
    let record: RejectionEmailRecord;
    let deliveredExternally = false;
    try {
      const response = await fetch('/api/applications/rejection-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName: target.candidateName,
          candidateEmail: target.candidateEmail,
          jobTitle: target.jobTitle,
          companyName: target.companyName,
          sentBy,
          matchPercentage: options?.matchPercentage,
          minMatchPercentage: requiredThreshold,
          autoRejected: options?.autoRejected,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.emailRecord) {
        throw new Error(data?.error || 'Error enviando notificación');
      }
      record = data.emailRecord as RejectionEmailRecord;
      deliveredExternally = Boolean(data.deliveredExternally);
    } catch {
      const scoreReason =
        options?.autoRejected && typeof options?.matchPercentage === 'number'
          ? `\nNuestra evaluación automática de requisitos determinó un cumplimiento del ${options.matchPercentage}% respecto al perfil solicitado (el mínimo requerido por la plataforma para avanzar de etapa es ${requiredThreshold}%).\n`
          : '\n';

      record = {
        toEmail: target.candidateEmail,
        toName: target.candidateName,
        subject: `Agradecimiento y actualización sobre tu postulación: ${target.jobTitle} — ${target.companyName}`,
        body:
          `Estimado/a ${target.candidateName},\n\n` +
          `Te agradecemos sinceramente por haber participado en el proceso de selección para la plaza de "${target.jobTitle}" en ${target.companyName}.` +
          scoreReason +
          `\nEn esta ocasión no quedaste seleccionado/a para dicha vacante, pero te invitamos cordialmente a fortalecer tu perfil y seguir aplicando a nuestras próximas plazas vacantes en Optimum Talent ATS+.\n\n` +
          `Atentamente,\nEquipo de Atracción de Talento · ${target.companyName}`,
        sentAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        sentBy: options?.autoRejected
          ? `Evaluador Automático Optimum Talent (Regla ${requiredThreshold}%)`
          : sentBy,
      };
    }

    void triggerEmailJsDispatch({
      toEmail: record.toEmail,
      userName: record.toName,
      subject: record.subject,
      message: record.body,
      alreadyDeliveredExternally: deliveredExternally,
    });

    return record;
  };

  const dispatchAdvanceNotification = async (params: {
    application: JobApplication;
    previousStage: ApplicationStage;
    newStage: ApplicationStage;
    matchPercentage?: number;
  }) => {
    const { application, previousStage, newStage, matchPercentage } = params;
    const candPhone =
      cvProfiles[application.candidateAccountId]?.general.phone?.trim() ||
      'WhatsApp registrado en perfil';

    let title = `¡Avanzaste a "${newStage}" en ${application.jobTitle}!`;
    let message = `Felicidades ${application.candidateName}, tu postulación para "${application.jobTitle}" en ${application.companyName} avanzó de "${previousStage}" a la etapa "${newStage}".`;
    let sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    let channels: CandidateNotification['channels'];
    let deliveredExternally = false;

    try {
      const response = await fetch('/api/applications/advance-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName: application.candidateName,
          candidateEmail: application.candidateEmail,
          candidatePhone: candPhone,
          jobTitle: application.jobTitle,
          companyName: application.companyName,
          previousStage,
          newStage,
          matchPercentage,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.dispatch) {
        throw new Error(data?.error || 'Error enviando notificación de avance');
      }
      title = data.dispatch.title;
      message = data.dispatch.message;
      sentAt = data.dispatch.sentAt;
      channels = data.dispatch.channels;
      deliveredExternally = Boolean(data.deliveredExternally);
    } catch {
      const matchText =
        typeof matchPercentage === 'number'
          ? ` (cumplimiento de requisitos: ${matchPercentage}%)`
          : '';
      channels = {
        platform: true,
        email: {
          sent: true,
          toEmail: application.candidateEmail,
          subject: `¡Avance en tu proceso de selección (${newStage}): ${application.jobTitle} — ${application.companyName}!`,
          body:
            `Estimado/a ${application.candidateName},\n\n` +
            `Nos complace informarte que has avanzado en el proceso de selección para "${application.jobTitle}" en ${application.companyName}${matchText}.\n\n` +
            `• Etapa anterior: ${previousStage}\n` +
            `• Nueva etapa actual: ${newStage}\n\n` +
            `Atentamente,\nEquipo de Atracción de Talento · ${application.companyName}`,
          sentAt,
        },
        whatsapp: {
          sent: true,
          toPhone: candPhone,
          message: `Hola ${application.candidateName} 👋, desde *Optimum Talent ATS+* (${application.companyName}) te confirmamos que tu postulación a *${application.jobTitle}* avanzó a la etapa *${newStage}*${matchText}.`,
          sentAt,
        },
      };
    }

    const newNotif: CandidateNotification = {
      id: `NOTIF-ADV-${Date.now()}-${Math.floor(10 + Math.random() * 89)}`,
      candidateAccountId: application.candidateAccountId,
      type: 'avance-proceso',
      title,
      message,
      createdAt: sentAt,
      read: false,
      jobId: application.jobId,
      jobTitle: application.jobTitle,
      companyName: application.companyName,
      applicationId: application.id,
      previousStage,
      newStage,
      channels,
    };

    setCandidateNotifications((prev) => [newNotif, ...prev]);

    const updatedAppWithNotif: JobApplication = {
      ...application,
      advanceNotifications: [
        {
          id: newNotif.id,
          stage: newStage,
          sentAt,
          emailTo: channels.email.toEmail,
          whatsappTo: channels.whatsapp.toPhone,
          message: channels.whatsapp.message,
        },
        ...(application.advanceNotifications || []),
      ],
    };

    setJobApplications((prev) =>
      prev.map((app) => (app.id === application.id ? updatedAppWithNotif : app))
    );

    if (canSyncFirestore && firebaseUser) {
      void saveNotificationToFirestore(newNotif, firebaseUser.uid);
      try {
        const jobSnap = await getDoc(doc(db, 'jobPostings', application.jobId));
        if (jobSnap.exists()) {
          void saveJobApplicationToFirestore(updatedAppWithNotif, firebaseUser.uid);
        }
      } catch {
        // Ignore if job only exists in local seed
      }
    }

    if (channels.email.sent) {
      void triggerEmailJsDispatch({
        toEmail: channels.email.toEmail,
        userName: application.candidateName,
        subject: channels.email.subject,
        message: channels.email.body,
        alreadyDeliveredExternally: deliveredExternally,
      });
    }
  };

  const handleApplyToJob = async (
    job: JobPosting,
    employmentForm?: EmploymentApplicationFormData
  ): Promise<JobApplication | null> => {
    if (!currentAccount || currentAccount.role !== 'candidate') return null;
    const already = jobApplications.some(
      (a) => a.jobId === job.id && a.candidateAccountId === currentAccount.id
    );
    if (already) return null;

    const candCv = cvProfiles[currentAccount.id] || createDefaultCandidateCv(currentAccount);
    const evalResult = evaluateCandidateEligibility(candCv, job);
    const evaluatedAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const requiredThreshold = evalResult.requiredMatchPercentage;
    const meetsMinimum = evalResult.meetsThreshold;

    if (meetsMinimum) {
      const approvedApp: JobApplication = {
        id: `APP-${Math.floor(1000 + Math.random() * 8999)}`,
        jobId: job.id,
        jobTitle: job.title,
        companyName: job.companyName,
        candidateAccountId: currentAccount.id,
        candidateName: employmentForm?.fullName?.trim() || currentAccount.fullName,
        candidateEmail: currentAccount.email,
        candidateCity: currentAccount.city,
        appliedAt: new Date().toISOString().slice(0, 10),
        status: 'Filtro IA / Revisión',
        matchPercentage: evalResult.matchPercentage,
        autoDecision: 'Aprobado para Avanzar',
        autoDecisionNote: `Cumplimiento del ${evalResult.matchPercentage}% (mínimo ${requiredThreshold}%). La plataforma aprobó automáticamente el avance a Filtro IA / Revisión.`,
        evaluatedAt,
        employmentApplicationForm: employmentForm,
      };
      setJobApplications((prev) => [approvedApp, ...prev]);
      if (canSyncFirestore && firebaseUser) {
        try {
          const jobSnap = await getDoc(doc(db, 'jobPostings', job.id));
          if (jobSnap.exists()) {
            await saveJobApplicationToFirestore(
              approvedApp,
              firebaseUser.uid,
              typeof jobSnap.data().createdByUid === 'string'
                ? jobSnap.data().createdByUid
                : undefined
            );
          }
        } catch {
          // Ignore if job not yet synced to Firestore
        }
      }
      void dispatchAdvanceNotification({
        application: approvedApp,
        previousStage: 'Postulado',
        newStage: 'Filtro IA / Revisión',
        matchPercentage: evalResult.matchPercentage,
      });
      return approvedApp;
    }

    const emailRecord = await sendProgrammedRejectionEmail(
      {
        candidateName: employmentForm?.fullName?.trim() || currentAccount.fullName,
        candidateEmail: currentAccount.email,
        jobTitle: job.title,
        companyName: job.companyName,
      },
      `Evaluador Automático Optimum Talent (Regla ${requiredThreshold}%)`,
      {
        matchPercentage: evalResult.matchPercentage,
        minMatchPercentage: requiredThreshold,
        autoRejected: true,
      }
    );

    const rejectedApp: JobApplication = {
      id: `APP-${Math.floor(1000 + Math.random() * 8999)}`,
      jobId: job.id,
      jobTitle: job.title,
      companyName: job.companyName,
      candidateAccountId: currentAccount.id,
      candidateName: employmentForm?.fullName?.trim() || currentAccount.fullName,
      candidateEmail: currentAccount.email,
      candidateCity: currentAccount.city,
      appliedAt: new Date().toISOString().slice(0, 10),
      status: 'Descartado',
      matchPercentage: evalResult.matchPercentage,
      autoDecision: 'Descartado Automáticamente',
      autoDecisionNote: `Cumplimiento del ${evalResult.matchPercentage}% (inferior al mínimo requerido del ${requiredThreshold}%). Descartado automáticamente con correo programado enviado.`,
      evaluatedAt,
      rejectionEmail: emailRecord,
      employmentApplicationForm: employmentForm,
    };
    setJobApplications((prev) => [rejectedApp, ...prev]);
    const candPhone = candCv.general.phone?.trim() || 'WhatsApp registrado en perfil';
    const discardNotif: CandidateNotification = {
      id: `NOTIF-DISC-${Date.now()}`,
      candidateAccountId: currentAccount.id,
      type: 'descarte-proceso',
      title: `Actualización de tu postulación: ${job.title}`,
      message: `Obtuviste ${evalResult.matchPercentage}% de cumplimiento (mínimo ${requiredThreshold}%). Se envió el correo de agradecimiento a ${emailRecord.toEmail}.`,
      createdAt: evaluatedAt,
      read: false,
      jobId: job.id,
      jobTitle: job.title,
      companyName: job.companyName,
      applicationId: rejectedApp.id,
      channels: {
        platform: true,
        email: {
          sent: true,
          toEmail: emailRecord.toEmail,
          subject: emailRecord.subject,
          body: emailRecord.body,
          sentAt: emailRecord.sentAt,
        },
        whatsapp: {
          sent: false,
          toPhone: candPhone,
          message: '',
          sentAt: evaluatedAt,
        },
      },
    };
    setCandidateNotifications((prev) => [discardNotif, ...prev]);
    if (canSyncFirestore && firebaseUser) {
      void saveNotificationToFirestore(discardNotif, firebaseUser.uid);
      try {
        const jobSnap = await getDoc(doc(db, 'jobPostings', job.id));
        if (jobSnap.exists()) {
          await saveJobApplicationToFirestore(rejectedApp, firebaseUser.uid);
        }
      } catch {
        // Ignore if job not yet synced to Firestore
      }
    }
    return rejectedApp;
  };

  const STAGE_ORDER: ApplicationStage[] = [
    'Postulado',
    'Filtro IA / Revisión',
    'Evaluación Psicométrica',
    'Entrevista',
    'Oferta',
    'Contratado',
  ];

  const handleAdvanceApplicationStage = (applicationId: string): ApplicationStage | null => {
    const targetApp = jobApplications.find((a) => a.id === applicationId);
    if (!targetApp || targetApp.status === 'Descartado') return null;

    const idx = STAGE_ORDER.indexOf(targetApp.status);
    if (idx === -1 || idx >= STAGE_ORDER.length - 1) return null;

    const previousStage = targetApp.status;
    const nextStage = STAGE_ORDER[idx + 1];

    const updatedApp: JobApplication = { ...targetApp, status: nextStage };
    setJobApplications((prev) =>
      prev.map((app) => (app.id === applicationId ? updatedApp : app))
    );

    if (canSyncFirestore && firebaseUser) {
      void saveJobApplicationToFirestore(updatedApp, firebaseUser.uid);
    }

    void dispatchAdvanceNotification({
      application: updatedApp,
      previousStage,
      newStage: nextStage,
      matchPercentage: targetApp.matchPercentage,
    });

    return nextStage;
  };

  const handleDiscardApplication = async (
    application: JobApplication
  ): Promise<RejectionEmailRecord> => {
    const sentBy = currentAccount?.email || 'optimuntalent@gmail.com';
    const relatedJob = jobPostings.find((j) => j.id === application.jobId);
    const requiredThreshold = getJobMinMatchPercentage(relatedJob);
    const emailRecord = await sendProgrammedRejectionEmail(
      {
        candidateName: application.candidateName,
        candidateEmail: application.candidateEmail,
        jobTitle: application.jobTitle,
        companyName: application.companyName,
      },
      sentBy,
      typeof application.matchPercentage === 'number'
        ? {
            matchPercentage: application.matchPercentage,
            minMatchPercentage: requiredThreshold,
            autoRejected: application.matchPercentage < requiredThreshold,
          }
        : undefined
    );

    const discardedApp: JobApplication = {
      ...application,
      status: 'Descartado',
      rejectionEmail: emailRecord,
    };
    setJobApplications((prev) =>
      prev.map((app) => (app.id === application.id ? discardedApp : app))
    );
    if (canSyncFirestore && firebaseUser) {
      void saveJobApplicationToFirestore(discardedApp, firebaseUser.uid);
    }
    return emailRecord;
  };

  const handleAutoEvaluateSingleApplication = async (
    application: JobApplication,
    job: JobPosting
  ): Promise<JobApplication> => {
    const candCv = resolveCandidateCv(
      application.candidateAccountId,
      application.candidateName,
      application.candidateEmail,
      application.candidateCity
    );
    const evalResult = evaluateCandidateEligibility(candCv, job);
    const evaluatedAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const requiredThreshold = evalResult.requiredMatchPercentage;
    const meetsMinimum = evalResult.meetsThreshold;

    if (meetsMinimum) {
      const previousStage = application.status;
      const nextStatus: ApplicationStage =
        application.status === 'Postulado' || application.status === 'Descartado'
          ? 'Filtro IA / Revisión'
          : application.status;
      const updatedApp: JobApplication = {
        ...application,
        status: nextStatus,
        matchPercentage: evalResult.matchPercentage,
        autoDecision: 'Aprobado para Avanzar',
        autoDecisionNote: `Cumplimiento del ${evalResult.matchPercentage}% (≥ ${requiredThreshold}%). Plataforma aprobó el avance en etapa ${nextStatus}.`,
        evaluatedAt,
      };
      setJobApplications((prev) =>
        prev.map((a) => (a.id === application.id ? updatedApp : a))
      );
      if (canSyncFirestore && firebaseUser) {
        void saveJobApplicationToFirestore(updatedApp, firebaseUser.uid);
      }
      if (previousStage !== nextStatus) {
        void dispatchAdvanceNotification({
          application: updatedApp,
          previousStage,
          newStage: nextStatus,
          matchPercentage: evalResult.matchPercentage,
        });
      }
      return updatedApp;
    }

    const emailRecord = await sendProgrammedRejectionEmail(
      {
        candidateName: application.candidateName,
        candidateEmail: application.candidateEmail,
        jobTitle: job.title,
        companyName: job.companyName,
      },
      `Evaluador Automático Optimum Talent (Regla ${requiredThreshold}%)`,
      {
        matchPercentage: evalResult.matchPercentage,
        minMatchPercentage: requiredThreshold,
        autoRejected: true,
      }
    );

    const discardedApp: JobApplication = {
      ...application,
      status: 'Descartado',
      matchPercentage: evalResult.matchPercentage,
      autoDecision: 'Descartado Automáticamente',
      autoDecisionNote: `Cumplimiento del ${evalResult.matchPercentage}% (inferior al mínimo del ${requiredThreshold}%). Descartado automáticamente con envío de correo programado.`,
      evaluatedAt,
      rejectionEmail: emailRecord,
    };
    setJobApplications((prev) =>
      prev.map((a) => (a.id === application.id ? discardedApp : a))
    );
    if (canSyncFirestore && firebaseUser) {
      void saveJobApplicationToFirestore(discardedApp, firebaseUser.uid);
    }
    return discardedApp;
  };

  const handleAutoEvaluateJobApplicants = async (
    job: JobPosting
  ): Promise<{ approvedCount: number; discardedCount: number }> => {
    const targetApps = jobApplications.filter(
      (a) => a.jobId === job.id && a.status !== 'Descartado' && a.status !== 'Contratado'
    );
    const updatesMap = new Map<string, JobApplication>();
    const advancedToNotify: Array<{
      app: JobApplication;
      previousStage: ApplicationStage;
      newStage: ApplicationStage;
      matchPercentage: number;
    }> = [];
    let approvedCount = 0;
    let discardedCount = 0;
    const evaluatedAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const requiredThreshold = getJobMinMatchPercentage(job);

    for (const app of targetApps) {
      const candCv = resolveCandidateCv(
        app.candidateAccountId,
        app.candidateName,
        app.candidateEmail,
        app.candidateCity
      );
      const evalResult = evaluateCandidateEligibility(candCv, job);
      const meetsMinimum = evalResult.meetsThreshold;

      if (meetsMinimum) {
        const previousStage = app.status;
        const nextStatus: ApplicationStage =
          app.status === 'Postulado' ? 'Filtro IA / Revisión' : app.status;
        approvedCount += 1;
        const updatedApp: JobApplication = {
          ...app,
          status: nextStatus,
          matchPercentage: evalResult.matchPercentage,
          autoDecision: 'Aprobado para Avanzar',
          autoDecisionNote: `Cumplimiento del ${evalResult.matchPercentage}% (≥ ${requiredThreshold}%). Plataforma aprobó el avance a ${nextStatus}.`,
          evaluatedAt,
        };
        updatesMap.set(app.id, updatedApp);
        if (previousStage !== nextStatus) {
          advancedToNotify.push({
            app: updatedApp,
            previousStage,
            newStage: nextStatus,
            matchPercentage: evalResult.matchPercentage,
          });
        }
      } else {
        const emailRecord = await sendProgrammedRejectionEmail(
          {
            candidateName: app.candidateName,
            candidateEmail: app.candidateEmail,
            jobTitle: job.title,
            companyName: job.companyName,
          },
          `Evaluador Automático Optimum Talent (Regla ${requiredThreshold}%)`,
          {
            matchPercentage: evalResult.matchPercentage,
            minMatchPercentage: requiredThreshold,
            autoRejected: true,
          }
        );
        discardedCount += 1;
        updatesMap.set(app.id, {
          ...app,
          status: 'Descartado',
          matchPercentage: evalResult.matchPercentage,
          autoDecision: 'Descartado Automáticamente',
          autoDecisionNote: `Cumplimiento del ${evalResult.matchPercentage}% (inferior al mínimo del ${requiredThreshold}%). Descartado automáticamente con correo programado enviado.`,
          evaluatedAt,
          rejectionEmail: emailRecord,
        });
      }
    }

    if (updatesMap.size > 0) {
      setJobApplications((prev) =>
        prev.map((a) => updatesMap.get(a.id) || a)
      );
      if (canSyncFirestore && firebaseUser) {
        for (const updated of updatesMap.values()) {
          void saveJobApplicationToFirestore(updated, firebaseUser.uid);
        }
      }
    }

    for (const item of advancedToNotify) {
      void dispatchAdvanceNotification({
        application: item.app,
        previousStage: item.previousStage,
        newStage: item.newStage,
        matchPercentage: item.matchPercentage,
      });
    }

    return { approvedCount, discardedCount };
  };

  const handleSendCandidateFollowUp = async (
    application: JobApplication
  ): Promise<FollowUpEmailRecord> => {
    const relatedJob = jobPostings.find((j) => j.id === application.jobId);
    const matchingCompanyAcc = accounts.find(
      (a) =>
        a.role === 'company' &&
        a.organization.toLowerCase() === application.companyName.toLowerCase()
    );
    const masterAcc = accounts.find((a) => a.role === 'master');

    const publisherRole: 'master' | 'company' =
      relatedJob?.createdByRole === 'master' ? 'master' : 'company';

    const publisherEmail =
      publisherRole === 'master'
        ? relatedJob?.createdByEmail || masterAcc?.email || 'optimuntalent@gmail.com'
        : relatedJob?.createdByEmail ||
          matchingCompanyAcc?.email ||
          masterAcc?.email ||
          'optimuntalent@gmail.com';

    let emailRecord: FollowUpEmailRecord;
    let deliveredExternally = false;

    try {
      const response = await fetch('/api/applications/followup-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName: application.candidateName,
          candidateEmail: application.candidateEmail,
          jobTitle: application.jobTitle,
          companyName: application.companyName,
          currentStage: application.status,
          publisherRole,
          publisherEmail,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.emailRecord) {
        throw new Error(data?.error || 'Error enviando seguimiento');
      }
      emailRecord = data.emailRecord as FollowUpEmailRecord;
      deliveredExternally = Boolean(data.deliveredExternally);
    } catch {
      const toName =
        publisherRole === 'master'
          ? 'Usuario Maestro · Optimum Talent ATS+'
          : `Equipo de Selección · ${application.companyName}`;
      emailRecord = {
        id: `FUP-${Date.now()}`,
        toEmail: publisherEmail,
        toName,
        recipientRole: publisherRole,
        subject: `Seguimiento de postulación (${application.status}): ${application.jobTitle} — ${application.candidateName}`,
        body:
          `Estimado/a ${toName},\n\n` +
          `Por este medio le saluda ${application.candidateName} (${application.candidateEmail}) para informarle que sigo muy pendiente del avance de mi proceso de selección para la plaza de "${application.jobTitle}" en ${application.companyName} (etapa actual: ${application.status}).\n\n` +
          `Quedo completamente atento/a para responder a la brevedad si requieren información adicional o alguna solicitud complementaria.\n\n` +
          `Atentamente,\n${application.candidateName}`,
        sentAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        stageAtSend: application.status,
      };
    }

    const updatedApp: JobApplication = {
      ...application,
      followUpMessages: [...(application.followUpMessages || []), emailRecord],
    };
    setJobApplications((prev) =>
      prev.map((app) => (app.id === application.id ? updatedApp : app))
    );
    if (canSyncFirestore && firebaseUser) {
      void saveJobApplicationToFirestore(updatedApp, firebaseUser.uid);
    }

    void triggerEmailJsDispatch({
      toEmail: emailRecord.toEmail,
      userName: emailRecord.toName,
      subject: emailRecord.subject,
      message: emailRecord.body,
      alreadyDeliveredExternally: deliveredExternally,
    });

    return emailRecord;
  };

  const emailToastElement = (
    <EmailStatusToast
      notification={emailToast}
      onDismiss={() => setEmailToast(null)}
    />
  );

  if (viewMode === 'landing') {
    return (
      <>
        <PublicLandingPage
          onOpenGeneralLogin={handleOpenGeneralLogin}
          onOpenMasterLogin={handleOpenMasterLogin}
          onSubmitDemoLead={handleSubmitDemoLead}
        />
        {emailToastElement}
      </>
    );
  }

  if (viewMode === 'login-master') {
    return (
      <>
        <MasterAuthGate
          accounts={accounts}
          onAuthenticated={handleAuthenticated}
          onGoogleAuthenticated={(user) => handleGoogleAuthenticated(user, 'master')}
          onBackToLanding={() => {
            history.replaceState(null, '', window.location.pathname);
            setViewMode('landing');
          }}
        />
        {emailToastElement}
      </>
    );
  }

  if (viewMode === 'login-general' || !currentAccount) {
    return (
      <>
        <AuthPortalGate
          initialRole={loginGeneralRole}
          accounts={accounts}
          onAuthenticated={handleAuthenticated}
          onGoogleAuthenticated={handleGoogleAuthenticated}
          onRegisterCandidate={handleRegisterCandidate}
          onSubmitCompanyRequest={handleSubmitDemoLead}
          onRequestPasswordRecovery={handleRequestPasswordRecovery}
          onVerifyPasswordRecovery={handleVerifyPasswordRecovery}
          onBackToLanding={() => setViewMode('landing')}
        />
        {emailToastElement}
      </>
    );
  }

  const activeCandidateCv: CandidateCvData | undefined =
    currentAccount.role === 'candidate'
      ? cvProfiles[currentAccount.id] || createDefaultCandidateCv(currentAccount)
      : undefined;

  const candidateApplications =
    currentAccount.role === 'candidate'
      ? jobApplications.filter((a) => a.candidateAccountId === currentAccount.id)
      : [];

  const myCandidateNotifications =
    currentAccount.role === 'candidate'
      ? candidateNotifications.filter((n) => n.candidateAccountId === currentAccount.id)
      : [];

  const unreadNotificationsCount = myCandidateNotifications.filter((n) => !n.read).length;

  const handleMarkNotificationAsRead = (notificationId: string) => {
    const target = candidateNotifications.find((n) => n.id === notificationId);
    setCandidateNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
    if (canSyncFirestore && firebaseUser && target) {
      void saveNotificationToFirestore({ ...target, read: true }, firebaseUser.uid);
    }
  };

  const handleMarkAllNotificationsAsRead = () => {
    if (!currentAccount) return;
    const toUpdate = candidateNotifications.filter(
      (n) => n.candidateAccountId === currentAccount.id && !n.read
    );
    setCandidateNotifications((prev) =>
      prev.map((n) =>
        n.candidateAccountId === currentAccount.id ? { ...n, read: true } : n
      )
    );
    if (canSyncFirestore && firebaseUser) {
      for (const n of toUpdate) {
        void saveNotificationToFirestore({ ...n, read: true }, firebaseUser.uid);
      }
    }
  };

  const renderSection = () => {
    if (currentAccount.role === 'master' && activeSection === 'accesos') {
      return (
        <MasterAccessSection
          accounts={accounts}
          demoLeads={demoLeads}
          masterEmail={currentAccount.email}
          onCreateAccount={handleCreateAccount}
          onCreateCompanyDemo5Days={handleCreateCompanyDemo5Days}
          onUpdateAccount={handleUpdateAccount}
          onDeleteAccount={handleDeleteAccount}
          onToggleAccountStatus={handleToggleAccountStatus}
          onConvertLeadToCompany={handleConvertLeadToCompany}
          onConvertLeadToDemo5Days={handleConvertLeadToDemo5Days}
          onExtendCompanyDemo5Days={handleExtendCompanyDemo5Days}
          onConvertDemoToFullPlan={handleConvertDemoToFullPlan}
        />
      );
    }

    switch (activeSection) {
      case 'notificaciones':
        return currentAccount.role === 'candidate' && activeCandidateCv ? (
          <CandidateNotificationsSection
            currentAccount={currentAccount}
            accounts={accounts}
            notifications={myCandidateNotifications}
            candidateApplications={candidateApplications}
            publishedJobs={jobPostings.filter((j) => j.status === 'Publicada')}
            candidateCv={activeCandidateCv}
            onMarkAsRead={handleMarkNotificationAsRead}
            onMarkAllAsRead={handleMarkAllNotificationsAsRead}
            onApplyToJob={handleApplyToJob}
            onSendFollowUp={handleSendCandidateFollowUp}
            onOpenVacancies={() => setActiveSection('vacantes')}
            onOpenCvEditor={() => setActiveSection('perfil-cv')}
          />
        ) : (
          <UxUiDashboardsSection
            profileRole={currentAccount.role}
            accountName={currentAccount.fullName}
          />
        );
      case 'vacantes':
        return (
          <VacanciesPortalSection
            currentAccount={currentAccount}
            accounts={accounts}
            cvProfiles={cvProfiles}
            jobPostings={jobPostings}
            jobApplications={jobApplications}
            candidateCv={activeCandidateCv}
            onCreateJob={handleCreateJob}
            onUpdateJob={handleUpdateJob}
            onApproveJob={handleApproveJob}
            onRejectJob={handleRejectJob}
            onToggleCloseJob={handleToggleCloseJob}
            onDeleteJob={handleDeleteJob}
            onApplyToJob={handleApplyToJob}
            onAdvanceApplicationStage={handleAdvanceApplicationStage}
            onDiscardApplication={handleDiscardApplication}
            onAutoEvaluateJobApplicants={handleAutoEvaluateJobApplicants}
            onAutoEvaluateSingleApplication={handleAutoEvaluateSingleApplication}
            onSendFollowUp={handleSendCandidateFollowUp}
            onOpenCvEditor={
              currentAccount.role === 'candidate'
                ? () => setActiveSection('perfil-cv')
                : undefined
            }
          />
        );
      case 'buscar-candidatos':
        return currentAccount.role !== 'candidate' ? (
          <CandidateSearchSection
            currentAccount={currentAccount}
            accounts={accounts}
            cvProfiles={cvProfiles}
            jobPostings={jobPostings}
            jobApplications={jobApplications}
            onGoToVacancies={() => setActiveSection('vacantes')}
          />
        ) : (
          <UxUiDashboardsSection
            profileRole={currentAccount.role}
            accountName={currentAccount.fullName}
          />
        );
      case 'ux-dashboards':
        return (
          <UxUiDashboardsSection
            profileRole={currentAccount.role}
            accountName={currentAccount.fullName}
            accountCountry={currentAccount.country}
            companyOrganization={
              currentAccount.role === 'company' ? currentAccount.organization : undefined
            }
            companyLogoUrl={
              currentAccount.role === 'company' ? currentAccount.logoUrl : undefined
            }
            onOpenCompanyEditor={
              currentAccount.role === 'company'
                ? () => setActiveSection('perfil-empresa')
                : undefined
            }
            onOpenCandidateSearch={
              currentAccount.role === 'company'
                ? () => setActiveSection('buscar-candidatos')
                : undefined
            }
            candidateCv={activeCandidateCv}
            candidateApplications={candidateApplications}
            jobPostings={jobPostings}
            onSendFollowUp={
              currentAccount.role === 'candidate'
                ? handleSendCandidateFollowUp
                : undefined
            }
            onOpenCvEditor={
              currentAccount.role === 'candidate'
                ? () => setActiveSection('perfil-cv')
                : undefined
            }
            onOpenVacancies={
              currentAccount.role === 'candidate'
                ? () => setActiveSection('vacantes')
                : undefined
            }
            onOpenNotifications={
              currentAccount.role === 'candidate'
                ? () => setActiveSection('notificaciones')
                : undefined
            }
            unreadNotificationsCount={unreadNotificationsCount}
          />
        );
      case 'modulos':
        return <PlatformModulesSection profileRole={currentAccount.role} />;
      case 'perfil-cv':
        return currentAccount.role === 'candidate' && activeCandidateCv ? (
          <CandidateCvEditor
            cvData={activeCandidateCv}
            onSaveCv={handleSaveCandidateCv}
            accountEmail={currentAccount.email}
            onChangePassword={handleCandidateChangePassword}
          />
        ) : (
          <UxUiDashboardsSection
            profileRole={currentAccount.role}
            accountName={currentAccount.fullName}
          />
        );
      case 'perfil-empresa':
        return currentAccount.role === 'company' ? (
          <CompanyProfileEditor
            companyAccount={currentAccount}
            onUpdateCompanyProfile={handleUpdateCompanyProfile}
          />
        ) : (
          <UxUiDashboardsSection
            profileRole={currentAccount.role}
            accountName={currentAccount.fullName}
          />
        );
      case 'ia':
        return currentAccount.role !== 'candidate' ? (
          <AiEngineSection />
        ) : (
          <UxUiDashboardsSection
            profileRole={currentAccount.role}
            accountName={currentAccount.fullName}
          />
        );
      case 'propuesta':
        return currentAccount.role === 'master' ? (
          <ValuePropositionSection />
        ) : (
          <UxUiDashboardsSection profileRole={currentAccount.role} />
        );
      case 'arquitectura':
        return currentAccount.role === 'master' ? (
          <TechArchitectureSection />
        ) : (
          <UxUiDashboardsSection profileRole={currentAccount.role} />
        );
      case 'base-datos':
        return currentAccount.role === 'master' ? (
          <DatabaseErdSection />
        ) : (
          <UxUiDashboardsSection profileRole={currentAccount.role} />
        );
      case 'roadmap-kpis':
        return currentAccount.role === 'master' ? (
          <RoadmapKpisSection />
        ) : (
          <UxUiDashboardsSection profileRole={currentAccount.role} />
        );
      case 'financiero':
        return currentAccount.role === 'master' ? (
          <FinancialModelSection />
        ) : (
          <UxUiDashboardsSection profileRole={currentAccount.role} />
        );
      case 'entregables':
        return currentAccount.role === 'master' ? (
          <DeliverablesSection />
        ) : (
          <UxUiDashboardsSection profileRole={currentAccount.role} />
        );
      default:
        return (
          <UxUiDashboardsSection
            profileRole={currentAccount.role}
            accountName={currentAccount.fullName}
            accountCountry={currentAccount.country}
            companyOrganization={
              currentAccount.role === 'company' ? currentAccount.organization : undefined
            }
            companyLogoUrl={
              currentAccount.role === 'company' ? currentAccount.logoUrl : undefined
            }
            onOpenCompanyEditor={
              currentAccount.role === 'company'
                ? () => setActiveSection('perfil-empresa')
                : undefined
            }
            onOpenCandidateSearch={
              currentAccount.role === 'company'
                ? () => setActiveSection('buscar-candidatos')
                : undefined
            }
            candidateCv={activeCandidateCv}
            candidateApplications={candidateApplications}
            jobPostings={jobPostings}
            onSendFollowUp={
              currentAccount.role === 'candidate'
                ? handleSendCandidateFollowUp
                : undefined
            }
            onOpenCvEditor={
              currentAccount.role === 'candidate'
                ? () => setActiveSection('perfil-cv')
                : undefined
            }
            onOpenVacancies={
              currentAccount.role === 'candidate'
                ? () => setActiveSection('vacantes')
                : undefined
            }
            onOpenNotifications={
              currentAccount.role === 'candidate'
                ? () => setActiveSection('notificaciones')
                : undefined
            }
            unreadNotificationsCount={unreadNotificationsCount}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F4F6F9] text-[#0F172A]">
      <SidebarNav
        currentAccount={currentAccount}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onLogout={handleLogout}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        unreadNotificationsCount={unreadNotificationsCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          currentAccount={currentAccount}
          activeSection={activeSection}
          onOpenMobile={() => setMobileOpen(true)}
          onGoToLanding={() => setViewMode('landing')}
          onLogout={handleLogout}
          unreadNotificationsCount={unreadNotificationsCount}
          onOpenNotifications={
            currentAccount.role === 'candidate'
              ? () => setActiveSection('notificaciones')
              : undefined
          }
          firebaseUser={firebaseUser}
          onConnectGoogleAuth={handleConnectGoogleAuthFromHeader}
        />

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1320px] w-full mx-auto">
          {renderSection()}
        </main>

        <footer className="px-4 sm:px-8 py-4 border-t border-slate-200 bg-white text-xs text-slate-500 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-[#0C336B]">Optimum Talent ATS+</span>
            <span>· {CORPORATE_CONTACT.location} ·</span>
            <a
              href={`mailto:${CORPORATE_CONTACT.email}`}
              className="text-[#0F7E8E] hover:underline font-mono"
            >
              {CORPORATE_CONTACT.email}
            </a>
            <span>·</span>
            <a href={CORPORATE_CONTACT.phones[0].href} className="hover:text-[#0C336B] font-mono">
              {CORPORATE_CONTACT.phones[0].display}
            </a>
            <span>/</span>
            <a href={CORPORATE_CONTACT.phones[1].href} className="hover:text-[#0C336B] font-mono">
              {CORPORATE_CONTACT.phones[1].display}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {CORPORATE_CONTACT.socialLinks.map((social) => (
              <a
                key={social.id}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                title={social.label}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-[#F8FAFC] text-[#0C336B] hover:border-[#0F7E8E]"
              >
                <SocialBrandIcon id={social.id} className="w-3.5 h-3.5" />
                <span>{social.label}</span>
              </a>
            ))}
            <a
              href={CORPORATE_CONTACT.presentationPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0C336B] text-white font-semibold hover:bg-[#0F7E8E]"
            >
              Presentación PDF
            </a>
          </div>
        </footer>
      </div>
      {emailToastElement}
    </div>
  );
}
