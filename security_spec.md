# Security Specification — Optimum Talent ATS+

## 1. Data Invariants
1. **Strict Identity & Role Integrity**: No user may self-assign `'master'` or `'company'` roles in `/users/{userId}` or `/accounts/{accountId}`. Self-registration is strictly scoped to `'candidate'` (`role == 'candidate'`), and `ownerUid` must equal `request.auth.uid`.
2. **Email Verification Enforcement**: Every write operation (`create`, `update`, `delete`) requires `request.auth.token.email_verified == true`.
3. **Bootstrapped Admin & RBAC Isolation**: Master privileges belong solely to verified `optimuntalent@gmail.com` or holders of `/admins/{uid}` documents. Regular users and companies cannot write to `/admins`.
4. **PII Isolation & Scoped Reads**: User profiles (`/users`), accounts (`/accounts`), demo leads (`/demoLeads`), CVs (`/cvProfiles`), job applications (`/jobApplications`), and candidate notifications (`/candidateNotifications`) forbid blanket `isSignedIn()` reads. Access is strictly restricted to the owning user (`ownerUid`/`candidateUid`), authorized company recruiters (`isCompanyUser()` where applicable for talent evaluation), or Master Admins (`isAdmin()`).
5. **Relational & Referential Integrity**: A `jobApplication` cannot be created unless the referenced `/jobPostings/{jobId}` document exists (`exists(...)`) and `candidateUid == request.auth.uid`.
6. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on `create` and remain immutable (`incoming().createdAt == existing().createdAt`) on `update`; `updatedAt` must equal `request.time` on both `create` and `update`.
7. **Terminal State Locking**: Once a `jobApplication` reaches `'Descartado'` or `'Contratado'`, or a `jobPosting` reaches `'Cerrada'`, non-admin transitions are blocked.
8. **Payload & Path Hardening**: Every document ID path variable is validated by `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars). Every string enforces `.size()` bounds, every array enforces `.size()` + first-element type guards, and every create/update enforces strict `hasAll` / `hasOnly` / `affectedKeys().hasOnly()` whitelists.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing (User Profile)**: Candidate creates `/users/otherUid` with `uid: "victim_uid"`. -> `PERMISSION_DENIED`.
2. **Privilege Escalation (Self-Assigned Role)**: Candidate creates `/users/{myUid}` with `role: "master"`. -> `PERMISSION_DENIED`.
3. **Email Spoofing (Unverified Admin Claim)**: Token has `email: "optimuntalent@gmail.com"` with `email_verified: false` attempting admin write. -> `PERMISSION_DENIED`.
4. **Ghost Field Injection (Shadow Update)**: Candidate updates `/cvProfiles/{myId}` injecting `isVerifiedBadge: true`. -> `PERMISSION_DENIED`.
5. **Orphaned Application Write**: Candidate creates `/jobApplications/APP-999` pointing to non-existent `jobId: "JOB-FAKE-404"`. -> `PERMISSION_DENIED`.
6. **Cross-Tenant PII Read**: Candidate A calls `get(/cvProfiles/ACC-CAND-202)` belonging to Candidate B. -> `PERMISSION_DENIED`.
7. **Blanket Query Scraping**: Candidate executes unfiltered `list` on `/jobApplications` or `/demoLeads`. -> `PERMISSION_DENIED`.
8. **Resource Poisoning (1MB ID / String Overflow)**: User writes a 2,000-char document ID or 100KB description string. -> `PERMISSION_DENIED`.
9. **Client Timestamp Tampering**: User creates `/jobPostings/JOB-200` with forged past `createdAt` timestamp instead of `serverTimestamp()`. -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: Company updates `/jobPostings/JOB-102` attempting to change `createdByUid` or `createdAt`. -> `PERMISSION_DENIED`.
11. **Terminal State Bypass**: Company updates a `'Descartado'` application back to `'Entrevista'`. -> `PERMISSION_DENIED`.
12. **Type Poisoning in Whitelisted Key**: Candidate updates `/jobApplications/APP-101` setting `followUpMessages` to a string or boolean instead of a list of maps. -> `PERMISSION_DENIED`.
