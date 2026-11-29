# Chupchap Backlog

Generated from \chupchap_jira_backlog.csv\. Status is \To do\ unless updated in Jira.

## Sprint 0 - Research and Planning

| ID | Type | Summary | Priority | Start | Due | Status |
|---:|---|---|---|---|---|---|
| 8 | Task | Decide the identity-decoupling model | High | 2026-11-30 | 2026-12-04 | To do |
| 9 | Task | Fix proposal inconsistencies | High | 2026-11-30 | 2026-12-11 | To do |
| 10 | Task | Finalise literature review and references | Medium | 2026-11-30 | 2026-12-11 | To do |
| 11 | Task | Ethics and consent for survey and usability testing | High | 2026-11-30 | 2026-12-04 | To do |
| 12 | Task | Design the requirements survey | High | 2026-11-30 | 2026-12-11 | To do |
| 13 | Task | Run the survey with Herald students | High | 2026-12-07 | 2026-12-18 | To do |
| 14 | Task | Analyse survey results and update requirements | Medium | 2026-12-14 | 2026-12-18 | To do |
| 15 | Task | Threat model v1 (STRIDE) for identity layer, JWT and reveal path | High | 2026-11-30 | 2026-12-18 | To do |
| 16 | Story | Wireframes (Figma): login, pseudonym choice, report form, report thread | High | 2026-11-30 | 2026-12-11 | To do |
| 17 | Story | Wireframes (Figma): note upload, inline correction view, version history | High | 2026-12-07 | 2026-12-18 | To do |
| 18 | Story | Wireframes (Figma): moderator dashboard, calendar, lost and found | Medium | 2026-12-14 | 2026-12-18 | To do |
| 19 | Task | Scope definition: MoSCoW and cut line for added scope | High | 2026-12-14 | 2026-12-18 | To do |
| 20 | Task | Repo and environment setup | High | 2026-12-14 | 2026-12-18 | To do |
| 73 | Task | Week 1 log and supervisor check-in | Medium | 2026-11-30 | 2026-12-04 | To do |
| 74 | Task | Week 2 log and supervisor check-in | Medium | 2026-12-07 | 2026-12-11 | To do |
| 75 | Task | Week 3 log and supervisor check-in | Medium | 2026-12-14 | 2026-12-18 | To do |

## Sprint 1 - Identity and Access

| ID | Type | Summary | Priority | Start | Due | Status |
|---:|---|---|---|---|---|---|
| 21 | Task | Database schema and migrations: USER and PSEUDONYM | High | 2026-12-21 | 2026-12-25 | To do |
| 22 | Task | Salted/keyed hash module with unit tests | High | 2026-12-21 | 2027-01-01 | To do |
| 23 | Story | College-email verification (OTP or magic link) | High | 2026-12-21 | 2027-01-01 | To do |
| 24 | Story | JWT session management | High | 2026-12-28 | 2027-01-01 | To do |
| 25 | Story | Session-bound (throwaway) pseudonym generation | High | 2026-12-28 | 2027-01-01 | To do |
| 26 | Story | Persistent pseudonym generation | High | 2026-12-28 | 2027-01-08 | To do |
| 27 | Task | Row-level security separating identity data from content | High | 2026-12-28 | 2027-01-08 | To do |
| 28 | Story | Role checks middleware (student, moderator, admin) | Medium | 2027-01-04 | 2027-01-08 | To do |
| 29 | Story | Authorised identity-reveal path with audit log | High | 2027-01-04 | 2027-01-08 | To do |
| 30 | Task | Sprint 1 security test: try to link pseudonym to user with DB-only access | High | 2027-01-04 | 2027-01-08 | To do |
| 31 | Task | Sprint 1 review and retro; update threat model | Medium | 2027-01-04 | 2027-01-08 | To do |
| 76 | Task | Week 4 log and supervisor check-in | Medium | 2026-12-21 | 2026-12-25 | To do |
| 77 | Task | Week 5 log and supervisor check-in | Medium | 2026-12-28 | 2027-01-01 | To do |
| 78 | Task | Week 6 log and supervisor check-in | Medium | 2027-01-04 | 2027-01-08 | To do |

## Sprint 2 - Reporting Module

| ID | Type | Summary | Priority | Start | Due | Status |
|---:|---|---|---|---|---|---|
| 32 | Task | Schema and migrations: REPORT and REPORT_REPLY (with flag support) | High | 2027-01-11 | 2027-01-15 | To do |
| 33 | Story | Report API bound to the current pseudonym | High | 2027-01-11 | 2027-01-22 | To do |
| 34 | Story | Submit report form with category | High | 2027-01-11 | 2027-01-22 | To do |
| 35 | Story | Threaded replies | High | 2027-01-25 | 2027-01-29 | To do |
| 36 | Story | Report status tracking (open, in review, resolved) | High | 2027-01-25 | 2027-02-05 | To do |
| 37 | Story | Abuse flagging by students | Medium | 2027-02-01 | 2027-02-05 | To do |
| 38 | Story | Moderator dashboard: review flagged items and take action | High | 2027-02-01 | 2027-02-12 | To do |
| 39 | Task | MODERATION_LOG entry for every moderator action | High | 2027-02-08 | 2027-02-12 | To do |
| 40 | Story | Socket.io live updates for report threads and status | Medium | 2027-01-25 | 2027-02-12 | To do |
| 41 | Task | Reporting tests and module OWASP checklist | High | 2027-02-08 | 2027-02-19 | To do |
| 42 | Task | Sprint 2 review and retro | Medium | 2027-02-15 | 2027-02-19 | To do |
| 79 | Task | Week 7 log and supervisor check-in | Medium | 2027-01-11 | 2027-01-15 | To do |
| 80 | Task | Week 8 log and supervisor check-in | Medium | 2027-01-18 | 2027-01-22 | To do |
| 81 | Task | Week 9 log and supervisor check-in | Medium | 2027-01-25 | 2027-01-29 | To do |
| 82 | Task | Week 10 log and supervisor check-in | Medium | 2027-02-01 | 2027-02-05 | To do |
| 83 | Task | Week 11 log and supervisor check-in | Medium | 2027-02-08 | 2027-02-12 | To do |
| 84 | Task | Week 12 log and supervisor check-in | Medium | 2027-02-15 | 2027-02-19 | To do |

## Sprint 3 - Notes Module

| ID | Type | Summary | Priority | Start | Due | Status |
|---:|---|---|---|---|---|---|
| 43 | Task | Schema: NOTE, NOTE_VERSION (new), NOTE_CORRECTION (anchor, status, resolved_by) | High | 2027-02-22 | 2027-02-26 | To do |
| 44 | Story | Upload note | High | 2027-02-22 | 2027-03-05 | To do |
| 45 | Story | Note viewer with inline correction anchors | High | 2027-03-01 | 2027-03-12 | To do |
| 46 | Story | Submit inline correction and discuss in a thread | High | 2027-03-08 | 2027-03-12 | To do |
| 47 | Story | Accept or reject a correction: accepted creates a new version | High | 2027-03-08 | 2027-03-19 | To do |
| 48 | Story | Version history view | Medium | 2027-03-15 | 2027-03-19 | To do |
| 49 | Story | Flag outdated or wrong content | Medium | 2027-03-15 | 2027-03-19 | To do |
| 50 | Story | Review signals: unresolved markers, correction counts, reviewed threshold | Medium | 2027-03-15 | 2027-03-26 | To do |
| 51 | Story | Correction notifications via Socket.io | Low | 2027-03-22 | 2027-03-26 | To do |
| 52 | Task | Notes tests and module OWASP checklist | High | 2027-03-22 | 2027-03-26 | To do |
| 53 | Task | Sprint 3 review and retro | Medium | 2027-03-22 | 2027-03-26 | To do |
| 54 | Task | Rework: Identity and Access fixes from feedback and testing | Medium | 2027-02-22 | 2027-03-05 | To do |
| 85 | Task | Week 13 log and supervisor check-in | Medium | 2027-02-22 | 2027-02-26 | To do |
| 86 | Task | Week 14 log and supervisor check-in | Medium | 2027-03-01 | 2027-03-05 | To do |
| 87 | Task | Week 15 log and supervisor check-in | Medium | 2027-03-08 | 2027-03-12 | To do |
| 88 | Task | Week 16 log and supervisor check-in | Medium | 2027-03-15 | 2027-03-19 | To do |
| 89 | Task | Week 17 log and supervisor check-in | Medium | 2027-03-22 | 2027-03-26 | To do |

## Sprint 4 - Campus Utilities

| ID | Type | Summary | Priority | Start | Due | Status |
|---:|---|---|---|---|---|---|
| 55 | Task | Decision point: go/no-go on added scope | High | 2027-03-29 | 2027-04-02 | To do |
| 56 | Story | Academic calendar: create and view events | Medium | 2027-03-29 | 2027-04-09 | To do |
| 57 | Story | Lost and found board: post and claim items | Medium | 2027-04-05 | 2027-04-16 | To do |
| 58 | Story | Pseudonymous contact flow for lost-and-found claims | Low | 2027-04-12 | 2027-04-16 | To do |
| 59 | Story | Event and listing notifications | Low | 2027-04-12 | 2027-04-16 | To do |
| 60 | Task | Sprint 4 review and retro | Medium | 2027-04-12 | 2027-04-16 | To do |
| 61 | Task | Rework: Reporting fixes from feedback and testing | Medium | 2027-03-29 | 2027-04-09 | To do |
| 90 | Task | Week 18 log and supervisor check-in | Medium | 2027-03-29 | 2027-04-02 | To do |
| 91 | Task | Week 19 log and supervisor check-in | Medium | 2027-04-05 | 2027-04-09 | To do |
| 92 | Task | Week 20 log and supervisor check-in | Medium | 2027-04-12 | 2027-04-16 | To do |

## Sprint 5 - Testing and Delivery

| ID | Type | Summary | Priority | Start | Due | Status |
|---:|---|---|---|---|---|---|
| 62 | Task | Security hardening | High | 2027-04-19 | 2027-04-30 | To do |
| 63 | Task | OWASP Top 10:2025 risk evaluation across all modules | High | 2027-04-19 | 2027-05-07 | To do |
| 64 | Task | Full functional and regression test pass | High | 2027-04-19 | 2027-04-30 | To do |
| 65 | Task | Usability testing with SUS | High | 2027-04-26 | 2027-05-07 | To do |
| 66 | Task | Evaluate peer-review quality of notes | Medium | 2027-04-26 | 2027-05-07 | To do |
| 67 | Task | Analyse findings and limitations | High | 2027-05-03 | 2027-05-07 | To do |
| 68 | Task | Write the final report | High | 2027-04-19 | 2027-05-14 | To do |
| 69 | Task | Prepare presentation and demo | High | 2027-05-03 | 2027-05-14 | To do |
| 70 | Task | Final submission: freeze repo, tag release, back up, submit | High | 2027-05-10 | 2027-05-14 | To do |
| 71 | Task | Rework: Identity and Access fixes from final security testing | Medium | 2027-04-19 | 2027-04-30 | To do |
| 72 | Task | Rework: Notes fixes from final testing | Medium | 2027-04-19 | 2027-04-30 | To do |
| 93 | Task | Week 21 log and supervisor check-in | Medium | 2027-04-19 | 2027-04-23 | To do |
| 94 | Task | Week 22 log and supervisor check-in | Medium | 2027-04-26 | 2027-04-30 | To do |
| 95 | Task | Week 23 log and supervisor check-in | Medium | 2027-05-03 | 2027-05-07 | To do |
| 96 | Task | Week 24 log and supervisor check-in | Medium | 2027-05-10 | 2027-05-14 | To do |


