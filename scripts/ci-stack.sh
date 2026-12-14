#!/bin/bash
set -euo pipefail
export ENGINE_KEY="$(openssl rand -hex 24)"
export LOCAL_MODE=true
export FP_DB_TEST=true
mvn -B -ntp -f backend-java/pom.xml package -DskipTests
python -m uvicorn app.main:app --app-dir ai-engine --host 127.0.0.1 --no-access-log > /tmp/fp-engine.log 2>&1 &
engine=$!
java -Xmx256m -jar backend-java/target/futurepath-1.0.0.jar > /tmp/fp-api.log 2>&1 &
backend=$!
node frontend/node_modules/vite/bin/vite.js frontend --host 127.0.0.1 --strictPort > /tmp/fp-ui.log 2>&1 &
web=$!
trap 'kill "$engine" "$backend" "$web" 2>/dev/null || true' EXIT
curl --retry 30 --retry-delay 2 --retry-connrefused -fsS http://127.0.0.1:8080/actuator/health
python scripts/smoke.py
mvn -B -ntp -f backend-java/pom.xml test
cd frontend
node e2e.mjs
