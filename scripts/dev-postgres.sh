#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if ! docker info >/dev/null 2>&1; then
  echo "Start Docker Desktop, then run npm run dev:postgres again."
  exit 1
fi
docker compose up -d db
for attempt in $(seq 1 45); do
  if docker compose exec -T db pg_isready -U borrower -d borrower >/dev/null 2>&1; then break; fi
  sleep 1
done
docker compose exec -T db pg_isready -U borrower -d borrower
export DATABASE_URL="postgresql://borrower:local-dev-only@127.0.0.1:5432/borrower"
exec bash scripts/dev-full.sh
