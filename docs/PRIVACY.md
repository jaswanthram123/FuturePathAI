# Data controls
The browser keeps drafts and the current selection in session storage. Theme preference uses local storage. Supabase sessions persist when configured. The local server has one shared identity. Anyone using the local workspace can view or erase that profile. Do not expose it to a network.

A simulation job stores inputs and results. Saved versions, conversations and PDFs may contain financial information. PDF generation is in memory. No report is shared by default. Explicit consent creates an anonymous score-only snapshot accessible to anyone with its fragment token for 24 hours. Revocation disables lookup. Previously downloaded copies remain outside the app's control. Expired rows are purged when new links are created.

Use Settings to export or delete data. Export covers profile, items and jobs. Live deletion requires server-only Supabase admin credentials. Cloud backups and provider logs may have separate retention. The bounded process cache may hold calculations until eviction or restart. Use synthetic data during evaluation.
