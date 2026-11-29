# Decision 03: Who Authorises an Identity Reveal

- **Status:** Proposed / open (Backlog ID 8c)
- **Proposed starting point:** Reveal requires an admin request plus a second approver, and is always audit-logged in `MODERATION_LOG`.
- **Context:** Moderators must not be able to reverse a pseudonym unilaterally. A two-person approval gate with mandatory audit logging ensures accountability for legal or serious safety escalations.
- **Open questions to resolve:** Define who the second approver is (e.g., college welfare/admin lead) and what evidence/reason fields are required in `MODERATION_LOG`.
