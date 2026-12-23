# Threat Model v1 (STRIDE) — Chupchap (CHUP id 15)

**Scope:** Identity-decoupling layer, JWT sessions, reporting module, and authorised identity-reveal path.  
**Decision Reference:** [01-identity-decoupling-model.md](decisions/01-identity-decoupling-model.md)

## 1. Assets
- Verified college email & password hash (`users`)
- Keyed HMAC secret (`HMAC_SECRET_KEY` / `identity_key`)
- AES-256-GCM reveal secret (`REVEAL_SECRET_KEY` / `reveal_key`)
- JWT signing secret (`JWT_SECRET`)
- Pseudonym mapping (`pseudonyms.sealed_user_ref`, `pseudonyms.identity_hash`)
- Immutable audit trail (`moderation_logs`)

## 2. Trust Boundaries
- Browser ↔ Next.js Frontend (`frontend/`)
- Frontend ↔ Express Backend API (`backend/`)
- Express Backend ↔ PostgreSQL (Supabase) with Row-Level Security
- Runtime environment / secrets manager ↔ Database (keys never stored in DB)

## 3. STRIDE Analysis
| Category | Component | Threat | Planned Mitigation | Status |
|---|---|---|---|---|
| **S**poofing | Auth / JWT | Attacker forges a JWT or switches `alg` to `none` to impersonate another pseudonym or moderator. | Explicitly check `alg === 'HS256'`, verify signature with `timingSafeEqual`, use short-lived tokens (15m), require verified `@heraldcollege.edu.np` email. | Implemented (`backend/src/auth/jwt.ts`) |
| **T**ampering | `pseudonyms.sealed_user_ref` | DB attacker alters ciphertext to point to a different user. | AES-256-GCM provides authenticated encryption (auth tag verified on decrypt; tampered ciphertext throws). | Implemented (`backend/src/crypto/identity.ts`) |
| **R**epudiation | Moderation & Reveal | Moderator hides a report or reveals a user without leaving a record. | Every moderation action and reveal writes a mandatory `moderation_logs` entry with actor, target, reason, and timestamp. | Implemented (`backend/src/moderation/routes.ts`) |
| **I**nformation Disclosure | `pseudonyms` & `reports` | DB-only read exposes which real user wrote a report. | No plain `user_id` column on `pseudonyms` or content tables; `identity_hash` uses keyed HMAC (`identity_key` outside DB); `sealed_user_ref` encrypted with `reveal_key` outside DB; RLS enabled. | Implemented (`001_identity_and_access.sql`) |
| **D**enial of Service | OTP Verification | Brute-force guessing of 6-digit OTP codes or flooding endpoints. | OTP attempts capped at 5 per code with 10-minute expiry. API rate limiting planned in Sprint 5 hardening (CHUP id 62). | Partial (`backend/src/auth/routes.ts`) |
| **E**levation of Privilege | Moderation & Reveal | A student calls moderator endpoints, or one moderator unilaterally reveals an identity. | `requireRole` middleware blocks non-moderators (`403`); reveal endpoint requires `admin`/`staff` plus a distinct second approver (`approverPseudonymId !== actor`). | Implemented (`backend/src/auth/middleware.ts`, `moderation/routes.ts`) |

## 4. Residual Risks & Limitations
- Full server compromise (app + both `identity_key` and `reveal_key`) breaks pseudonymity.
- Network timing correlation between login and posting is out of scope for this prototype.
- Key rotation is out of scope (acknowledged in decision note).
