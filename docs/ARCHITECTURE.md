# Architecture
Vite proxies /api to Spring. The production frontend instead uses VITE_API_URL directly. Supabase handles email and Google sign-in when configured. Spring verifies the access token and derives owner IDs. Local mode uses a single fixed test identity and must run only on loopback or the isolated development network.

Workspace.java manages owner-scoped records, transactional quota increments, private HTTP requests and one worker with twelve queue slots. Jobs transition from PENDING to RUNNING and then COMPLETED or FAILED. Cancellation prevents a late result from being saved. A submitted computation may still consume CPU. On startup all unfinished jobs are failed, so run one API instance per schema. Results are recomputed from inputs when a saved version opens.

FastAPI handles schema validation, parsing, simulation, explanation and PDF creation. The combined Docker image supervises the two children as a non-root user. Only Spring binds publicly. The web container serves the local build and forwards API calls. No distributed queue or external analytics is used.
