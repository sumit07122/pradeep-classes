# Phase 1: Full Repository & Production Audit Report
**Pradeep Classes ERP**  
*Repository:* `https://github.com/sumit07122/pradeep-classes`  
*Working Branch:* `feat/erp-foundation`  
*Audit Completed:* November 25, 2026  
*Status:* **AUDIT COMPLETED — DEFECTS CATALOGUED — NOT YET PRODUCTION READY**

---

## 1. Executive Summary

This audit assesses the architectural, operational, and security readiness of the Pradeep Classes ERP codebase. The objective is to establish an institutional management system where institute owners, administrators, accountants, and teachers can manage day-to-day operations autonomously with zero code modifications.

While foundational components (Express backend provisioning, RBAC rules, Tailwind styling, and Firestore security rules) exist, several **Critical** and **High-severity** architectural shortcomings prevent safe production deployment. Most notably, **silent fallback to mock/demo data across all service layers** conceals database permission and connection failures, presenting fabricated records to end users.

---

## 2. System Architecture & Tech Stack

| Layer | Technology | Current Implementation Status |
| :--- | :--- | :--- |
| **Frontend Framework** | React 19.0.1 + Vite 6.2.3 | Active, functional, builds successfully with Vite |
| **Styling & Design** | Tailwind CSS 4.1.14 + Lucide Icons | Active, but suffers from inconsistent button & font styling |
| **Routing & Auth** | React Router 7.14.2 + Firebase Auth | Active, includes demo bypass shortcuts needing isolation |
| **Database & Rules** | Cloud Firestore + `firestore.rules` | Highly granular rules written; requires verified emails |
| **Backend API** | Express 4.21.2 + TSX (port 5173/configurable) | Provisioning routes implemented with Firebase Admin SDK |
| **Role-Based Access** | 4-Tier: Owner, Admin, Accountant, Teacher | RBAC hierarchy defined; teachers require batch-level isolation |
| **Test Suite** | Unit tests via `tsx` (10 test suites) | Passing individually; missing unified `npm test` script |

---

## 3. Comprehensive Findings Matrix

Findings are prioritized by severity:
- **Critical:** Poses direct data loss, authentication bypass, or false operational feedback risks.
- **High:** Blocks full self-service administrative workflows or enterprise compliance.
- **Medium:** Usability, test tooling, or performance limitations.
- **Low:** Minor styling warnings or code cleanliness.

### Critical Findings

#### [CRIT-01] Silent Fallback to Mock/Demo Fixtures in Core Services
- **Location:** `src/erp/studentService.ts`, `academicService.ts`, `attendanceService.ts`, `feeService.ts`, `curriculumService.ts`, `communicationService.ts`, `staffService.ts`
- **Issue:** Every service catches Firestore query errors in empty `catch {}` blocks and returns hardcoded constants (`DEMO_STUDENTS`, `DEMO_BATCHES`, `DEMO_COURSES`, etc.) if the snapshot is empty or query fails:
  ```typescript
  try {
    const q = query(collection(db, 'students'), where('instituteId', '==', instituteId));
    const snapshot = await getDocs(q);
    // ...
  } catch {}
  if (results.length === 0) {
    results = [...DEMO_STUDENTS];
  }
  ```
- **Impact:** When a user logs in with unverified email (failing `firestore.rules`), or if Firestore is empty/misconfigured, fake records are shown. Edits made by the user silently fail or get mixed with demo data, creating immense liability.
- **Remediation:** Remove all silent catch demo fallbacks. Throw typed errors or return empty arrays `[]` when legitimate data is empty; display actionable alerts to administrators.

#### [CRIT-02] 1-Click Evaluation Demo Bypass in Login Form
- **Location:** `src/pages/portal/PortalLogin.tsx`, `src/context/AuthContext.tsx`
- **Issue:** Quick-login evaluation buttons invoke `loginAsDemoRole(...)`, setting `sessionStorage.setItem('pc_erp_demo_role', role)` and mocking user tokens (`getIdToken: async () => 'demo-token'`).
- **Impact:** Enables unauthenticated users to impersonate Institute Owners and view mock management modules without valid Firebase credentials.
- **Remediation:** Gate demo logins behind explicit development environment flags (`import.meta.env.DEV`), or completely remove them for production builds.

---

### High Severity Findings

#### [HIGH-01] Non-Operational Placeholder Dashboard Shells
- **Location:** `src/pages/portal/OwnerDashboard.tsx`, `AdminErpDashboard.tsx`, `AccountantDashboard.tsx`, `TeacherDashboard.tsx`
- **Issue:** All four role dashboards render static `WorkspaceDashboardShell` with "Next Phase" / "Scheduled" badges rather than active operational telemetry.
- **Impact:** Institute Owner and staff cannot see real-time student counts, daily attendance rates, fee collection figures, or urgent notices upon logging in.
- **Remediation:** Replace placeholder shells with live analytical widgets, quick-action drawers, and notification counters tied to real Firestore data.

#### [HIGH-02] Inconsistent Typography and Button Styling
- **Location:** UI components, buttons across portals (as confirmed by live screenshot audit)
- **Issue:** Inconsistent font family declarations and missing standard button design variants result in mismatched fonts (including serif fallbacks) and inconsistent button dimensions.
- **Impact:** Gives the ERP an unpolished, unprofessional appearance unbefitting enterprise software.
- **Remediation:** Enforce a unified typography scale (Inter/sans-serif) and standardized Button variants (`primary`, `secondary`, `outline`, `ghost`, `destructive`) with uniform heights, padding, and hover states.

#### [HIGH-03] Missing `npm test` Script in `package.json`
- **Location:** `package.json`
- **Issue:** `package.json` lacks a `"test"` script. Running `npm test` results in `npm error Missing script: "test"`.
- **Impact:** Automated CI/CD pipelines cannot run unit tests without custom commands.
- **Remediation:** Add a comprehensive test runner script (`"test": "tsx scripts/run-all-tests.ts"`) that runs all 10 unit test suites.

#### [HIGH-04] Incomplete Student Management Operations
- **Location:** `src/pages/portal/StudentManagement.tsx`, `src/erp/studentService.ts`
- **Issue:** Lacks auto-incrementing/custom admission number sequences, student photograph/document uploads, fee plan linking, bulk CSV/Excel import/export, printable admission applications, and student ID card generation.
- **Impact:** Administrators must perform manual workarounds outside the software.
- **Remediation:** Implement complete student lifecycle management as detailed in Phase 3.

#### [HIGH-05] Financial Operations Lack Audit Immutability & Receipts
- **Location:** `src/pages/portal/FeeManagement.tsx`, `src/erp/feeService.ts`
- **Issue:** Payment receipts cannot be printed or exported as PDF vouchers. Expense ledger and refund request workflows are absent. No double-submission concurrency guards exist.
- **Impact:** Critical for accounting compliance and parent dispute prevention.
- **Remediation:** Implement printable receipts, expense tracking, daily collection reports, and audited refund flows as detailed in Phase 6.

---

### Medium Severity Findings

#### [MED-01] Teacher Data Isolation Incomplete in Client Queries
- **Location:** `src/erp/attendanceService.ts`, `src/erp/studentService.ts`
- **Issue:** Firestore rules correctly restrict permissions, but client components do not pre-filter batches and students assigned specifically to the logged-in teacher, causing query rejections.
- **Remediation:** Filter student and attendance queries by `teacherId` / `assignedBatches` when the active role is `teacher`.

#### [MED-02] Firestore Security Rules Emulator Test Compatibility
- **Location:** `src/erp/firestore.emulator.test.ts`
- **Issue:** `@firebase/rules-unit-testing` has peer dependency conflicts with `firebase@12.12.1`, preventing offline security rules regression tests from running in standard Node environments.
- **Remediation:** Decouple rules unit testing with an emulator runner script or compatible testing container.

---

### Low Severity Findings

#### [LOW-01] Vite Bundle Chunk Size Warning
- **Location:** `vite.config.ts`, `dist/`
- **Issue:** Build output warns that JavaScript chunks exceed 500 kB (primarily Lucide icons and Leaflet maps).
- **Remediation:** Configure `build.rollupOptions.output.manualChunks` in `vite.config.ts` to separate vendor libraries.

---

## 4. Verification Check

| Verification Step | Command | Result |
| :--- | :--- | :--- |
| **Vite Production Build** | `npm.cmd run build` | **PASSED** (10.85s, 0 errors) |
| **TypeScript Typecheck** | `npm.cmd run lint` (`tsc --noEmit`) | **PASSED** (0 errors) |
| **RBAC Unit Tests** | `npx tsx src/erp/rbac.test.ts` | **PASSED** (7/7 tests passed) |
| **Academic Unit Tests** | `npx tsx src/erp/academic.test.ts` | **PASSED** (2/2 tests passed) |
| **Attendance Unit Tests** | `npx tsx src/erp/attendance.test.ts` | **PASSED** (2/2 tests passed) |
| **Communication Unit Tests** | `npx tsx src/erp/communication.test.ts` | **PASSED** (6/6 tests passed) |
| **Exam Unit Tests** | `npx tsx src/erp/exam.test.ts` | **PASSED** (3/3 tests passed) |
| **Fee Unit Tests** | `npx tsx src/erp/fee.test.ts` | **PASSED** (2/2 tests passed) |
| **Staff Unit Tests** | `npx tsx src/erp/staff.test.ts` | **PASSED** (5/5 tests passed) |
| **Student Unit Tests** | `npx tsx src/erp/student.test.ts` | **PASSED** (2/2 tests passed) |
| **Security Unit Tests** | `npx tsx src/erp/security.test.ts` | **PASSED** (11/11 tests passed) |
| **Server Provisioning Tests** | `npx tsx server/provisioning.test.ts` | **PASSED** (3/3 tests passed) |
