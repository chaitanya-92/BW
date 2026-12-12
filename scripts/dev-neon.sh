#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -z "${DATABASE_URL:-}" ]; then
  printf 'Paste the direct Neon PostgreSQL connection string (input hidden): '
  IFS= read -rs DATABASE_URL
  printf '\n'
fi
if [[ "$DATABASE_URL" != postgresql://* || "$DATABASE_URL" != *".neon.tech/"* || "$DATABASE_URL" != *"sslmode=require"* || "$DATABASE_URL" == *"-pooler."* ]]; then
  echo "Use the direct (pooling disabled) Neon PostgreSQL URL with sslmode=require."
  exit 1
fi
export DATABASE_URL
exec bash scripts/dev-full.sh
