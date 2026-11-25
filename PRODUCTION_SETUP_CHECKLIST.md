# Pradeep Classes ERP — Production Setup & Infrastructure Checklist

**System:** Pradeep Classes ERP  
**Target Environment:** Production  
**Reference Domain:** `app.pradeepclasses.in` / `pradeepclasses.in`  
**Date:** November 25, 2026

---

## 1. Firebase Infrastructure Setup

- [ ] **Firebase Project Creation & Plan**
  - Project ID: Confirm production Firebase project (Blaze plan recommended for Cloud Functions / Admin SDK scale).
  - Web App Registration: Generate Firebase Web Config (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).

- [ ] **Firebase Authentication Configuration**
  - Sign-in Provider: Enable **Email/Password**.
  - Disable public self-registration if students/staff should only be provisioned by administrators.
  - Authorized Domains: Add `pradeepclasses.in`, `app.pradeepclasses.in`, and localhost for development.
  - Email Templates: Configure customized Password Reset and Email Verification sender address (e.g., `noreply@pradeepclasses.in`).

- [ ] **Cloud Firestore Database**
  - Database Location: Select closest region (e.g., `asia-south1` Mumbai).
  - Deploy Security Rules:
    ```bash
    firebase deploy --only firestore:rules
    ```
  - Indexes: Deploy required composite indexes for multi-field queries:
    - `students`: `instituteId` ASC + `status` ASC + `admissionDate` DESC
    - `fee_payments`: `instituteId` ASC + `status` ASC + `paymentDate` DESC
    - `attendance_records`: `instituteId` ASC + `batchId` ASC + `date` DESC

- [ ] **Firebase Storage**
  - Bucket: Create secure bucket for student photographs, documents, and institute branding.
  - Storage Security Rules: Restrict write access to authenticated institute staff; restrict file size to < 5MB per document.

---

## 2. Backend Server & Admin SDK Provisioning

- [ ] **Service Account Key Configuration**
  - In Firebase Console -> Project Settings -> Service accounts, generate a private key JSON.
  - Set Environment Variable:
    ```env
    FIREBASE_SERVICE_ACCOUNT_KEY='{"type":"service_account","project_id":"...","private_key":"...","client_email":"..."}'
    ```
    *OR* configure path:
    ```env
    GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
    ```

- [ ] **Express Server Environment Variables (`.env`)**
  ```env
  PORT=5173
  NODE_ENV=production
  CORS_ORIGIN=https://app.pradeepclasses.in,https://pradeepclasses.in
  VITE_FIREBASE_API_KEY=your_api_key
  VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
  VITE_FIREBASE_PROJECT_ID=your_project_id
  VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
  VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
  VITE_FIREBASE_APP_ID=your_app_id
  ```

---

## 3. Deployment & Hosting Verification

- [ ] **Build Verification**
  - Run production build clean:
    ```bash
    npm run build
    ```
  - Verify static assets in `dist/`.

- [ ] **Server Process Management**
  - For Node/Express host: Configure PM2, Docker, or Vercel/Render serverless handler.
  - Ensure reverse proxy (Nginx or Cloudflare) routes `/api/*` to the Express server and `/*` to `dist/index.html`.

- [ ] **CORS & Security Headers**
  - Verify `helmet` or security middleware sets `X-Content-Type-Options: nosniff` and `X-Frame-Options: SAMEORIGIN`.
  - Rate Limiter active on `/api/erp/provisioning/*` (currently 15 req/min per IP in `server/middleware/rateLimiter.ts`).

---

## 4. Disaster Recovery & Data Backup

- [ ] **Automated Firestore Daily Export**
  - Schedule Cloud Function or Cloud Scheduler job to export Firestore collections daily to Google Cloud Storage (GCS).
- [ ] **Point-in-Time Recovery (PITR)**
  - Enable Firestore 7-day Point-in-Time Recovery for instantaneous rollback in crisis conditions.
- [ ] **Staff Audit Trail**
  - Verify all administrative deletions and role changes record an immutable entry in `audit_logs` collection.
