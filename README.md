# Chupchap

A pseudonymous campus reporting and peer-reviewed academic notes platform for **Herald College Kathmandu** (6CS007 Project & Professionalism).

- **Student:** Nishan Gurung (ID: 2517266, Group: L6CG4)
- **Supervisor:** Sarayu Gautam

## Tech Stack
- **Frontend:** Next.js 15 (App Router, TypeScript)
- **Backend:** Node.js + Express (TypeScript, Socket.io, Vitest)
- **Database:** PostgreSQL via Supabase (SQL migrations + Row-Level Security)
- **Auth & Crypto:** Short-lived JWT + refresh tokens (`HS256`), `scrypt` password hashing, keyed HMAC-SHA256, AES-256-GCM (`sealed_user_ref`)

## Current Progress
- **Identity & Access:** `@heraldcollege.edu.np` registration and rate-limited OTP verification, login with `persistent` or `throwaway` pseudonyms, short-lived JWTs + `/api/auth/refresh`, role-based middleware, and a two-person audited identity reveal path.
- **Database:** PostgreSQL migrations in `database/migrations/` for `users`, `pseudonyms`, `moderation_logs`, `reports`, `report_replies`, `abuse_flags`, `notes`, `note_versions`, `note_corrections`, `note_correction_replies`, and `note_reviews`, with Row-Level Security policies on identity tables.
- **Reporting & Moderation:** Pseudonymous report submission by category, threaded replies, abuse flagging, moderation actions with mandatory audit logging, and Socket.io live updates.
- **Peer-Reviewed Notes:** Markdown note upload, text-selection inline corrections, discussion threads on corrections, accept/reject workflow creating new versions while preserving older ones, flagging outdated notes, and a 3-reviewer peer-review threshold.
- **Frontend:** Pages for `/auth`, `/reports`, `/notes`, and `/moderation`.

## Project Layout
- `frontend/` — Next.js App Router web app
- `backend/` — Express + Socket.io API server
- `database/migrations/` — PostgreSQL schema and RLS migrations
- `docs/design/` — Identity decoupling decision note and STRIDE threat model

## Running Locally

### 1. Environment Variables
Copy `.env.example` to `.env` and set your local secrets. Do not commit `.env`.

### 2. Backend
```bash
cd backend
npm install
npm run dev
```
- Lint: `npm run lint`
- Test: `npm test`
- Build: `npm run build`
- Health check: `GET http://localhost:4000/health`

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
- Lint: `npm run lint`
- Build: `npm run build`
