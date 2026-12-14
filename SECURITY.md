# Security notes
Report security issues privately to the repository owner. Avoid publishing logs with tokens, credentials, inputs or personal details.

The local single-user profile has no authentication. Never set LOCAL_MODE=true on a public host. Keep DOCS disabled in production. Use exact allowed origins, HTTPS, private database connections and independent credentials. Only browser-safe Supabase publishable values belong in VITE variables. The private engine rejects missing or incorrect keys. Rotate compromised secrets and remove any public exposure before further testing.

JWT claim checks, ownership predicates, request limits, database quotas, CSP, explicit share consent, expiry and revocation mitigate common risks. This is not a security certification. Before a public launch, run real cross-account and signing-key rotation tests, verify deletion and token revocation semantics, restrict schema roles, add distributed abuse controls and retention, scan Java and container dependencies and review production CSP. The generic JSON document endpoint permits flexible shapes, and malformed records can disrupt their owner's views.
