-- Sprint 1: Identity & Access (CHUP ids 21, 27, 29)
-- Follows 01-identity-decoupling-model.md:
--   No plain user_id on PSEUDONYM; uses sealed_user_ref (AES-256-GCM) and keyed HMAC identity_hash.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'moderator', 'admin', 'staff')),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pseudonyms (
  pseudonym_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  handle TEXT NOT NULL,
  identity_hash TEXT, -- HMAC-SHA256(identity_key, normalised_email) for persistent; NULL for throwaway
  sealed_user_ref TEXT NOT NULL, -- AES-256-GCM encrypted user_id (key held outside DB)
  type TEXT NOT NULL CHECK (type IN ('throwaway', 'persistent')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pseudonyms_identity_hash ON pseudonyms (identity_hash) WHERE identity_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS moderation_logs (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type TEXT NOT NULL CHECK (action_type IN ('hide', 'dismiss', 'escalate', 'status_change', 'reveal_request', 'reveal_approve')),
  target_type TEXT NOT NULL CHECK (target_type IN ('report', 'report_reply', 'note', 'pseudonym')),
  target_id UUID NOT NULL,
  moderator_id UUID NOT NULL REFERENCES users(user_id),
  approver_id UUID REFERENCES users(user_id), -- required for two-person reveal approval
  related_pseudonym_id UUID REFERENCES pseudonyms(pseudonym_id),
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row-Level Security separating identity data from content (CHUP id 27)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE pseudonyms ENABLE ROW LEVEL SECURITY;
ALTER TABLE moderation_logs ENABLE ROW LEVEL SECURITY;

-- Deny all direct client/anon reads on identity and moderation tables;
-- only the backend service role (and authorised RPCs) may access them.
DROP POLICY IF EXISTS deny_all_users ON users;
CREATE POLICY deny_all_users ON users FOR ALL USING (FALSE);

DROP POLICY IF EXISTS deny_all_pseudonyms ON pseudonyms;
CREATE POLICY deny_all_pseudonyms ON pseudonyms FOR ALL USING (FALSE);

DROP POLICY IF EXISTS deny_all_moderation_logs ON moderation_logs;
CREATE POLICY deny_all_moderation_logs ON moderation_logs FOR ALL USING (FALSE);
