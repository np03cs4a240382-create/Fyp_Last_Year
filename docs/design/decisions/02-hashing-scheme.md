# Decision 02: Keyed HMAC vs. Plain Salted Hash

- **Status:** Proposed / open (Backlog ID 8b)
- **Proposed starting point:** Keyed HMAC (e.g., HMAC-SHA256 with a server-side secret key).
- **Context:** A plain salted hash protects against rainbow tables if the salt is unique, but a keyed HMAC prevents offline dictionary/brute-force attacks by someone who only has read access to the database without the server-side key.
- **Open questions to resolve:** Confirm key rotation policy and how session-bound (throwaway) vs. persistent pseudonyms differ in their HMAC inputs.
