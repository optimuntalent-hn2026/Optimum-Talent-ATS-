/**
 * Security Rules Adversarial Verification Suite (Phase 0 TDD)
 * Evaluates the "Dirty Dozen" payloads against firestore.rules using @firebase/rules-unit-testing
 * when running against the Firebase Local Emulator Suite.
 */

export interface DirtyDozenCase {
  id: string;
  title: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payloadSummary: Record<string, unknown>;
}

export const DIRTY_DOZEN_SECURITY_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    title: 'Identity Spoofing on /users/{userId}',
    collection: 'users/victim_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { uid: 'victim_uid', role: 'candidate' },
  },
  {
    id: 'DD-02',
    title: 'Privilege Escalation via Self-Assigned master role',
    collection: 'users/attacker_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { uid: 'attacker_uid', role: 'master' },
  },
  {
    id: 'DD-03',
    title: 'Email Spoofing with email_verified=false',
    collection: 'accounts/ACC-EMP-999',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authToken: { email: 'optimuntalent@gmail.com', email_verified: false } },
  },
  {
    id: 'DD-04',
    title: 'Ghost Field Shadow Update on CV Profile',
    collection: 'cvProfiles/ACC-CAND-201',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { isVerifiedBadge: true },
  },
  {
    id: 'DD-05',
    title: 'Orphaned Job Application with non-existent jobId',
    collection: 'jobApplications/APP-ORPHAN-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { jobId: 'JOB-DOES-NOT-EXIST', status: 'Postulado' },
  },
  {
    id: 'DD-06',
    title: 'Cross-Tenant Candidate PII Get Request',
    collection: 'cvProfiles/ACC-CAND-202',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { callerRole: 'candidate', callerUid: 'other_candidate_uid' },
  },
  {
    id: 'DD-07',
    title: 'Unscoped Blanket List Query on Demo Leads',
    collection: 'demoLeads',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { callerRole: 'candidate', queryFilter: 'none' },
  },
  {
    id: 'DD-08',
    title: 'Resource Poisoning with Oversized Description / ID',
    collection: 'jobPostings/' + 'A'.repeat(250),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { titleLength: 2000 },
  },
  {
    id: 'DD-09',
    title: 'Forged Client Timestamp Bypassing request.time',
    collection: 'jobPostings/JOB-FORGED-TS',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { createdAt: '1999-01-01T00:00:00Z' },
  },
  {
    id: 'DD-10',
    title: 'Immutable createdByUid Mutation on Update',
    collection: 'jobPostings/JOB-102',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { createdByUid: 'hijacked_uid' },
  },
  {
    id: 'DD-11',
    title: 'Terminal State Bypass from Descartado to Entrevista',
    collection: 'jobApplications/APP-CLOSED',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { existingStatus: 'Descartado', nextStatus: 'Entrevista' },
  },
  {
    id: 'DD-12',
    title: 'Value Type Poisoning on followUpMessages',
    collection: 'jobApplications/APP-1001',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { followUpMessages: 'malicious_string' },
  },
];
