# FuturePath AI delivery status

14 December 2026 · Local and GitHub delivery. Live cloud services deferred at the owner's request. Full production acceptance remains open.

## Implemented and verified
- Phases 1–4. Monorepo, Java 21 / Spring Boot 4.2, Vite and Python 3.12 setup, Windows startup and shutdown, PostgreSQL on loopback and Flyway migrations V1–V2. The tested host used PostgreSQL 19.0. Compose specifies 18.
- Phases 6–11. Local persistence, asynchronous simulation completion, deterministic monthly cash flow, EMI, compounding, inflation, six seeded distributions, percentile bands, constraints, weights, What-If adjustments and fallback parsing. Hyderabad and Bangalore expenses ₹18,000 / ₹27,000 and savings ₹12,000 / ₹16,000. A ₹5,000 rent increase changes Bangalore savings to ₹11,000.
- Phases 12–15. Browser tests exercised city salary equivalence, EMI, rules-only guidance, profile update, goals, decision save, PDF download, tree rendering and anonymous score-only link creation, viewing and revocation. A separate database test used different subject IDs for decisions, goals, reports, trees and conversations. Standard users were denied admin metrics.
- Phases 16–19. Local Python 11 tests, Java 9 tests including PostgreSQL isolation and JWT claim validation, Vitest 4 tests. Local API smoke checks passed. Chrome desktop and mobile viewport captures in docs/screens. No violations found on four tested views under the selected axe rules. npm audit and pip-audit found no known issues in their checked sets. Tracked-file pattern scan passed. Initial public main pushed and verified. [First CI run](https://github.com/jaswanthram123/FuturePathAI/actions/runs/49244405729) passed. [Full-stack CI](https://github.com/jaswanthram123/FuturePathAI/actions/runs/49247422662) then passed with a PostgreSQL 18 service, smoke checks and the browser workflow. Updated the official setup actions after deprecation notices. Windows stop/start confirmed on all four ports. Development fixtures are isolated from the new local workspace database.

## Implemented but not fully verified
- Supabase PKCE flow, token verification, Google button when configured, account recovery and deletion require live accounts. Local single-user mode deliberately has no sign-in.
- Editable city/role examples, custom metrics, manual event tree editing, saved versions and checklists, notification controls, JSON/CSV and print exports, dark theme, cancellation, quotas, queue restart recovery, share expiration, admin aggregates and optional local Ollama classification need broader integration coverage.
- Docker, Compose and Render blueprint unverified. Windows working sets observed around 241 MiB for Java and 60 MiB for Python at one point. This is not a peak-load or free-host certification. Vite reports a large chart bundle and a compiler directive warning. Flyway warns about PostgreSQL 19. Mockito warns about agent attachment.
- Mobile testing used Chromium emulation. Real iOS and Android, assistive technology, offline recovery, stress tests, PDF Unicode and long-title layout need review. PDF uses built-in Latin fonts.
- INR-only core. Hindi/Telugu navigation is partial. City values beyond the two example budgets require user input. Career requirements are examples. The assistant uses narrow rules and offers no live model by default. Local tests use illustrative records.

## Deferred by owner / external authorization
Phase 20. No Supabase, Google Cloud OAuth, Render or other hosting resources configured. No live URLs. Follow docs/DEPLOYMENT.md only if deployment is resumed. Keep costs at ₹0.

## Not implemented or incomplete
- Detailed subcategory-specific fields and net-worth models, complete financial and career metrics, live sourced city and exchange-rate research, full multi-variable sensitivity and all requested chart variants.
- Full tree validation, nested expected values and branch collapse, side-by-side version diffs, full retrospective forecasts, granular milestone reminders, advanced assistant tools and complete translation.
- Hosted Gemini/Groq integration, general-purpose conversational AI, ML training, dataset administration and full operational dashboard. No trained model claims.
- Fully normalized relational domain schema, migration/runtime privilege separation, comprehensive production audit trail, per-user storage caps, complete identity revocation and all security tests. Java/container vulnerability audits and independent security review are outstanding.
- Full design-library integration, frontend lint beyond type checking and production performance qualification. Shared reports intentionally expose ordered scores only.

## Resume
Start with README.md and docs/ACCEPTANCE.md. The original detailed brief is local at docs/REQUIREMENTS.md. Local-history commits remain on a private local branch. Publish only main. In a disposable local database, set FP_DB_TEST=true with DB_URL, DB_USER and DB_PASSWORD available after applying migrations to run the rollback-only ownership test. Use the browser workflow only on example data. Never push .env files or local-history.

