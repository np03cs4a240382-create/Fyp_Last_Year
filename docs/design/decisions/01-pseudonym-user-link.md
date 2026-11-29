# Decision 01: Keep or Drop `PSEUDONYM.user_id`

- **Status:** Proposed / open (Backlog ID 8a)
- **Proposed starting point:** Drop `PSEUDONYM.user_id`.
- **Context:** Keeping `user_id` directly on the `PSEUDONYM` table creates a direct foreign-key link between a user and their pseudonymous content if the database is compromised.
- **Open questions to resolve:** Confirm how persistent pseudonyms are re-derived at login without storing `user_id` on `PSEUDONYM`, and how the authorised reveal path resolves an identity if `user_id` is dropped.
