# Chupchap

A cryptographically decoupled pseudonymous campus reporting and peer-reviewed academic notes platform for **Herald College Kathmandu** (6CS007 Project & Professionalism).

- **Student:** Nishan Gurung (ID: 2517266, Group: L6CG4)
- **Supervisor:** Sarayu Gautam
- **Last Updated:** 2026-12-22

---

## Tech Stack
- **Frontend:** Next.js 15 (App Router, TypeScript)
- **Backend:** Node.js + Express (TypeScript, Socket.io, Vitest)
- **Database:** PostgreSQL via Supabase (SQL migrations + Row-Level Security)
- **Auth & Crypto:** Short-lived JWT + Refresh tokens (`HS256`), `scrypt` password hashing, keyed HMAC-SHA256, AES-256-GCM (`sealed_user_ref`)

---

## What Has Been Done Till Date (`2026-12-22`)

### 1. Monorepo & CI Setup (`CHUP id 20`)
- Initialised `Fyp_Last_Year` with separate `frontend/` and `backend/` TypeScript projects.
- Added `.env.example`, `.gitignore`, GitHub issue/PR templates, and `.github/workflows/ci.yml`.

### 2. Design & Security Documentation (`CHUP ids 8, 15`)
- **Identity Decoupling Decision** (`docs/design/decisions/01-identity-decoupling-model.md`):
  - Dropped plain `user_id` from `pseudonyms`; replaced with `sealed_user_ref` (AES-256-GCM, `reveal_key` outside DB).
  - Keyed HMAC-SHA256 (`identity_key` outside DB) for persistent pseudonyms.
  - Throwaway pseudonyms are random per session, yet revealable under two-person approval + `moderation_logs`.
- **STRIDE Threat Model** (`docs/design/threat-model.md`):
  - Analysed Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, and Elevation of Privilege with mapped mitigations.

### 3. Database Migrations (`CHUP ids 21, 27, 32`)
- `database/migrations/001_identity_and_access.sql`: `users`, `pseudonyms`, `moderation_logs`, and Row-Level Security (`deny_all_*` policies).
- `database/migrations/002_reporting_module.sql`: `reports`, `report_replies`, and `abuse_flags` referencing `pseudonym_id` only.

### 4. Backend APIs, Real-Time & Tests (`CHUP ids 22–41`)
- **Identity & Auth** (`backend/src/crypto/identity.ts`, `backend/src/auth/`):
  - `@heraldcollege.edu.np` email registration & rate-limited OTP verification.
  - Login supporting `persistent` and `throwaway` pseudonyms.
  - Short-lived JWT access tokens + `/api/auth/refresh` endpoint + `requireRole` middleware.
- **Reporting & Moderation** (`backend/src/reports/`, `backend/src/moderation/`):
  - Create/list pseudonymous reports with categories (`facilities`, `assessment`, `harassment`, `teacher_feedback`, `other`).
  - Threaded replies (`GET/POST /api/reports/:id/replies`) and duplicate-safe abuse flagging (`POST /api/reports/:id/flag`).
  - Moderator actions (`status_change`, `dismiss`, `hide`, `escalate`) with mandatory `moderation_logs` entries.
  - Two-person authorised identity reveal (`POST /api/moderation/reveal`).
- **Real-Time** (`backend/src/realtime/socket.ts`):
  - Socket.io server emitting `report:reply` and `report:status` events per report room.
- **Tests:** `npm test` passing (**3 test files, 8/8 tests**, including DB-only linking attack checks).

### 5. Frontend Pages (`CHUP ids 23–38`)
- `/auth` — Register, OTP verification, and login (persistent/throwaway pseudonym selector).
- `/reports` — Submit reports, view status, expand/post threaded replies, and flag abuse.
- `/moderation` — Review flagged reports, update status, dismiss/hide/escalate, view audit logs, and execute two-person reveals.

---

## Repository Structure
- `frontend/` — Next.js App Router application
- `backend/` — Express + Socket.io API server
- `database/migrations/` — PostgreSQL migrations & RLS policies
- `docs/design/` — Identity decoupling decision & STRIDE threat model

---

## Getting Started

### 1. Environment Variables
Copy `.env.example` to `.env` and fill in local values. Never commit `.env` files.

### 2. Backend (`backend/`)
```bash
cd backend
npm install
npm run dev
```
- Lint: `npm run lint`
- Test: `npm test`
- Build: `npm run build`
- Health check: `GET http://localhost:4000/health`

### 3. Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
- Lint: `npm run lint`
- Build: `npm run build`
