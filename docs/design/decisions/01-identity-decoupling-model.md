# Decision: identity decoupling model (CHUP id 8)

Status: **Proposed**, waiting for supervisor check (Sarayu Gautam)
Owner: Nishan Gurung
Date: 29 Nov 2026

## Why this needs deciding

The proposal currently says two things that don't fit together. Section 1.3 says the link back to the real account is never stored in a form someone with only the database could read. But the ERD has `PSEUDONYM` pointing back at `USER`, and if that is a plain `user_id` column then anyone who can read the database can read the link. So the claim in my academic question wouldn't actually hold. This note picks one model and the proposal gets edited to match it.

## What I'm going with

**1. No plain `user_id` on `PSEUDONYM`.**
The column is replaced by `sealed_user_ref`, which is the user id encrypted with AES-256-GCM. The key for that sits outside the database. A person who only has the DB sees ciphertext. This keeps the data model at nine entities, no new table.

**2. Keyed HMAC for the identity hash, not a plain salted hash.**
`identity_hash = HMAC-SHA256(identity_key, normalised college email)`. College emails are a small, predictable set (my own student ID format is guessable), so a normal salted hash can be brute-forced by anyone holding a DB copy. With HMAC they would also need `identity_key`, which lives in the environment or a secrets manager and never in the repo or the DB. A persistent pseudonym can be rederived at login from the same HMAC, which a random per-user salt would not allow.

**3. Throwaway pseudonyms are random, but still revealable.**
A throwaway pseudonym is generated fresh each session and has no link to the hash. Its `sealed_user_ref` is written at creation so a serious case can still be traced. I'm choosing this because the project is about accountability as much as privacy, and a harassment report under an untraceable pseudonym would defeat that.

**4. Who can authorise a reveal (to confirm with supervisor).**
Proposed: a request from a designated college staff member (role to be agreed, not a moderator), approved by a second person, with a written reason. Moderators cannot approve a reveal alone. Every step goes into `MODERATION_LOG`. The reveal uses a separate key (`reveal_key`) from the identity key, so one leaked key doesn't open both things.

## What this does not protect against

- If the server is fully compromised (app plus both keys), pseudonymity is gone. This is a practical design, not a formal proof, which the proposal already admits in its limitations.
- Losing `reveal_key` means nobody can ever reveal. Losing `identity_key` means persistent pseudonyms break for everyone. Key rotation is out of scope for this project.
- Someone who can watch live traffic and timing on the server might still correlate a login with a post. Not handled here.

## Edits needed in the proposal

- Section 1.3 / Solution: replace "salted hashing" with "a keyed hash (HMAC) and authenticated encryption".
- Section 3.2 (ERD text): "each pseudonym carries a salted identity hash and a type" becomes "a keyed identity hash, an encrypted user reference, and a type".
- Tech stack: "Node's built-in crypto module does the salted hashing" becomes "does the keyed hashing (HMAC) and the encryption".
- Limitations: "salted hashing and JWTs" becomes "keyed hashing, encryption and JWTs".
- Use case and ERD figures: relabel the "salted hash step" and replace the `user_id` link with `sealed_user_ref`.
- Reveal flow: show the two-person approval and the log entry.

## Related backlog items

id 22 (hash module and tests, rename to keyed HMAC), id 27 (row-level security), id 29 (reveal path and audit log), id 30 (DB-only linking attack test), id 15 (threat model).

## Still open

- Who the designated staff role is (ask supervisor).
- Whether the college would accept a two-person approval in practice.
