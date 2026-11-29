# Chupchap

A cryptographically decoupled pseudonymous campus reporting and peer-reviewed academic notes platform for **Herald College Kathmandu** (6CS007 Project & Professionalism).

- **Student:** Nishan Gurung (ID: 2517266, Group: L6CG4)
- **Supervisor:** Sarayu Gautam

## Tech Stack
- **Frontend:** Next.js (App Router, TypeScript)
- **Backend:** Node.js + Express (TypeScript, Vitest)
- **Database:** PostgreSQL via Supabase
- **Real-Time:** Socket.io (planned)
- **Auth & Crypto:** JWT, bcrypt, Node `crypto` (keyed HMAC)

## Repository Structure
- `frontend/` — Next.js App Router application
- `backend/` — Express API server
- `database/migrations/` — Planned PostgreSQL schema & migrations
- `docs/` — Backlog, design decisions, threat model, ethics, survey, weekly logs, and report placeholders

## Getting Started

### Prerequisites
- Node.js 20+ and npm

### 1. Environment Variables
Copy `.env.example` to `.env` in the root (and/or inside `backend/` and `frontend/` as needed) and fill in your local values. Never commit `.env` files.

> **Supabase setup note:** Create a Supabase project, copy the PostgreSQL connection string into `DATABASE_URL` and the project URL into `SUPABASE_URL`.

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

## Sprint Plan (24 Weeks: 30 Nov 2026 – 14 May 2027)
- **Sprint 0 (Weeks 1–3):** Research & Planning (`2026-11-30` to `2026-12-18`)
- **Sprint 1 (Weeks 4–6):** Identity & Access (`2026-12-21` to `2027-01-08`)
- **Sprint 2 (Weeks 7–12):** Reporting Module (`2027-01-11` to `2027-02-19`)
- **Sprint 3 (Weeks 13–17):** Notes Module (`2027-02-22` to `2027-03-26`)
- **Sprint 4 (Weeks 18–20):** Campus Utilities — added scope (`2027-03-29` to `2027-04-16`)
- **Sprint 5 (Weeks 21–24):** Testing & Delivery (`2027-04-19` to `2027-05-14`)
