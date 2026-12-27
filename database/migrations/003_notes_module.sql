-- Notes module tables: notes, versions, inline corrections, and peer review signals

CREATE TABLE IF NOT EXISTS notes (
  note_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  module_code TEXT NOT NULL,
  current_version INT NOT NULL DEFAULT 1,
  pseudonym_id UUID NOT NULL REFERENCES pseudonyms(pseudonym_id),
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS note_versions (
  version_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES notes(note_id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  content TEXT NOT NULL,
  created_by_pseudonym_id UUID NOT NULL REFERENCES pseudonyms(pseudonym_id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (note_id, version_number)
);

CREATE TABLE IF NOT EXISTS note_corrections (
  correction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES notes(note_id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  anchor_text TEXT NOT NULL,
  start_offset INT NOT NULL,
  end_offset INT NOT NULL,
  suggestion TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'rejected')),
  pseudonym_id UUID NOT NULL REFERENCES pseudonyms(pseudonym_id),
  resolved_by_pseudonym_id UUID REFERENCES pseudonyms(pseudonym_id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS note_correction_replies (
  reply_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  correction_id UUID NOT NULL REFERENCES note_corrections(correction_id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  pseudonym_id UUID NOT NULL REFERENCES pseudonyms(pseudonym_id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS note_reviews (
  review_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID NOT NULL REFERENCES notes(note_id) ON DELETE CASCADE,
  pseudonym_id UUID NOT NULL REFERENCES pseudonyms(pseudonym_id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (note_id, pseudonym_id)
);
