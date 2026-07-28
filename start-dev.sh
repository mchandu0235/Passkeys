#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "Starting API on :8001 …"
cd "$ROOT/backend"
if [[ ! -d .venv ]]; then
  python3 -m venv .venv
  .venv/bin/pip install -r requirements.txt
fi
.venv/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8001 &
API_PID=$!

echo "Starting web on :5173 …"
cd "$ROOT/web"
[[ -d node_modules ]] || npm install
npm run dev &
WEB_PID=$!

trap 'kill $API_PID $WEB_PID 2>/dev/null || true' EXIT
echo "API  http://localhost:8001/docs"
echo "Web  http://localhost:5173"
wait
