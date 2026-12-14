# API guide
Import [the collection](FuturePath.postman_collection.json). The local base is http://127.0.0.1:8080/api/v1. Use a Supabase bearer token when LOCAL_MODE is false. Never put privileged keys in Postman collections. Interactive [Swagger](http://127.0.0.1:8080/swagger-ui/index.html) and [OpenAPI](http://127.0.0.1:8080/v3/api-docs) are local opt-ins.

| Method | Path | Purpose |
|---|---|---|
| POST | /demo | Public two-option example capped at 60 months and 1,000 paths |
| GET, PATCH | /profile | Read and merge the caller's details |
| GET, DELETE | /export, /account | Download records or permanently erase account |
| GET, POST | /decisions, /goals, /reports, /runs, /notifications, /conversations, /trees, /templates, /outcomes, /preferences, /drafts | List latest 50 per zero-based page or create a JSON item |
| GET, PUT, PATCH, DELETE | /{kind}/{id} | Read, replace, merge or delete an owned document |
| POST | /decisions/{id}/duplicate | Clone owned data |
| POST | /simulations | Enqueue a validated-on-execution job and return its UUID |
| GET, DELETE | /simulations/{id} | Inspect state and result or request cancellation |
| POST | /simulate, /finance, /pdf | Recalculate synchronously, compute loan schedule or return PDF |
| POST | /ai/parse-decision, /ai/clarifications, /ai/chat, /ai/explain | Text plus optional decision or local classifier consent |
| POST, GET | /shares | Create a redacted link with explicit consent or list active links |
| DELETE | /shares/{id} | Revoke your link |
| POST | /shared | Public lookup with token supplied in body |
| GET | /admin/metrics | Server-authorized aggregate statistics |

A missing item returns 404. Input limits include 256 KiB request bodies, 120 months and two to five alternatives. Field names and defaults are in ai-engine/app/model.py. A 422 response asks for corrected assumptions. Queue overload and daily limits return 429. Resource UUIDs are generated server-side. City and career planners run client-side. The API returns JSON or PDF and includes X-Request-Id.
