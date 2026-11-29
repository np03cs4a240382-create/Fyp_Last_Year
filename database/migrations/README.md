# Database Migrations

PostgreSQL (Supabase) migrations will live here.

## Planned Tables
- `USER` — Verified institutional accounts (email, password/OTP, role, verification status)
- `PSEUDONYM` — Session-bound or persistent pseudonyms (`pseudonym_id`, handle, identity hash, type)
- `REPORT` — Pseudonymous campus reports (linked to `pseudonym_id` only)
- `REPORT_REPLY` — Threaded replies on reports (linked to `pseudonym_id` only)
- `MODERATION_LOG` — Audit log of all moderator actions and authorised identity reveals
- `NOTE` — Shared academic notes (linked to `pseudonym_id` only)
- `NOTE_VERSION` — Immutable version history for notes
- `NOTE_CORRECTION` — Inline correction threads anchored to specific parts of a note
- `CALENDAR_EVENT` — Campus academic calendar events (added scope)
