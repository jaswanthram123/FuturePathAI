# <img src="frontend/public/path.svg" width="36" alt=""> FuturePath AI

**Better decisions. Clearer futures.**

Compare two to five alternatives using monthly cash flow, seeded simulations and a weighted decision matrix. The local workspace works without an API subscription. This is a development release with a tested local path. Hosted sign-in and deployment are pending.

![FuturePath career comparison](docs/screens/home.png)

## Try it

On Windows x64 with JAVA_HOME pointing to JDK 21, Maven 3.9, Python 3.12 and Node 24, run from the project root in PowerShell.

```powershell
.\setup.ps1
.\start.ps1
# When finished
.\stop.ps1
```

The setup script uses an existing Maven wrapper cache when possible. On a clean machine it initializes an isolated PostgreSQL cluster on 55432 with randomly generated local credentials. It preserves an existing .env file, which must contain working database credentials if present. Local resources live in ignored .local and .venv folders. If PowerShell blocks scripts, use an approved shell or Compose. Avoid changing machine-wide policy.

Open [FuturePath](http://127.0.0.1:5173) or the [interactive example](http://127.0.0.1:5173/example). The API listens on [8080](http://127.0.0.1:8080/actuator/health), [Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html) is local only and the private engine listens on 8000. Local mode uses a single profile shared by people on this computer. Use illustrative data.

For Docker on Windows, macOS or Linux, run `docker compose up --build` from a clean checkout and visit [localhost:5173](http://localhost:5173). Run `docker compose down` to stop. The separate database volume persists. Shell wrappers are available as `sh setup.sh` and `sh start.sh`. Docker configuration has not been exercised on the development host.

## What to explore

- Open **New decision**, choose Hyderabad vs Bangalore, verify take-home pay separately from CTC and select priorities.
- The example leaves ₹12,000 and ₹16,000 monthly. Increasing Bangalore rent by ₹5,000 reduces the second figure to ₹11,000. These are examples, with no claim about market prices.
- Review conditional percentiles, savings targets, score components and constraints. Change assumptions and save another version.
- Try the EMI schedule, skill checklist, budgets, goal tracking and a decision tree. Download PDF, CSV or JSON. Private links expose only anonymous scores in option order.
- Intent extraction and explanations use transparent rules by default. A configured local Ollama instance can classify topics with opt-in. No hosted AI calls or trained prediction models.

![Decision results](docs/screens/results.png)

[Mobile capture](docs/screens/mobile.png) · [Example report view](docs/screens/example.png)

## Architecture

```mermaid
flowchart LR
  UI[React + Vite] -->|JSON| API[Spring Boot 4 / Java 21]
  UI -. PKCE when configured .-> Auth[Supabase Auth]
  API -. signing keys .-> Auth
  API --> DB[(PostgreSQL / Flyway)]
  API -->|private key header| AI[FastAPI]
  AI --> Math[NumPy / SciPy]
  AI --> PDF[ReportLab]
  AI -. optional local classification .-> Ollama
```

The frontend uses TypeScript, Tailwind, React Router, TanStack Query, Axios, Zod, React Hook Form, Recharts and React Flow. SQL lives in backend-java/src/main/resources/db/migration. The API uses parameterized Spring JDBC queries with database-backed quotas and a bounded queue. The Python service is in ai-engine/app. See [architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), [engine](docs/AI_ENGINE.md) and [methodology](docs/SIMULATION_METHODOLOGY.md).

## Verify locally

```powershell
. .\scripts\common.ps1
$m = Find-MavenBinary
& $m -f backend-java/pom.xml test
Push-Location ai-engine
..\.venv\Scripts\python.exe -m pytest -q
Pop-Location
.\.venv\Scripts\python.exe scripts/smoke.py
Push-Location frontend
npm.cmd test
npm.cmd run build
node e2e.mjs
Pop-Location
python scripts/scan.py
```

Smoke and browser tests require running local services. Browser tests need Chrome and write example records, a demo name and screenshots. Use a disposable workspace. CI runs the build, type checks, npm and Python audits, a tracked credential-pattern scan, PostgreSQL 18 integration tests, API smoke tests and the Chrome workflow. The scan covers selected patterns only.

## Operations

See [API and Postman](docs/API.md), [configuration and deployment](docs/DEPLOYMENT.md), [free plans](docs/FREE_TIER_LIMITS.md), [privacy](docs/PRIVACY.md), [security](SECURITY.md), [troubleshooting](docs/TROUBLESHOOTING.md), [release status](PROGRESS.md) and [license](LICENSE). No public service has been provisioned. The complete original brief is retained only in the local workspace.

