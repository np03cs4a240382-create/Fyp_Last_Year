# Threat Model v1 (STRIDE) — Skeleton

**Backlog ID:** 15 (Sprint 0)
**Scope:** Identity-decoupling layer, JWT sessions, and authorised identity-reveal path.

## 1. Assets
- Verified college email & user credentials (`USER`)
- Pseudonym seed / HMAC secret key
- JWT signing & refresh secrets
- `MODERATION_LOG` audit trail

## 2. Trust Boundaries
- Browser ↔ Next.js Frontend
- Frontend ↔ Express Backend API
- Express Backend ↔ PostgreSQL (Supabase) with Row-Level Security

## 3. STRIDE Analysis (To Be Completed)
| Category | Component | Threat | Planned Mitigation | Status |
|---|---|---|---|---|
| **S**poofing | | | | To do |
| **T**ampering | | | | To do |
| **R**epudiation | | | | To do |
| **I**nformation Disclosure | | | | To do |
| **D**enial of Service | | | | To do |
| **E**levation of Privilege | | | | To do |
