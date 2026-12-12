#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -f .env.neon ]; then
  # Parse only DATABASE_URL as data, never execute the environment file as shell code.
  DATABASE_URL="$(sed -n 's/^DATABASE_URL=//p' .env.neon)"
elif [ -z "${DATABASE_URL:-}" ]; then
  echo "Missing .env.neon. Run npm run setup:neon first."
  exit 1
fi
if [[ "$DATABASE_URL" != postgresql://* || "$DATABASE_URL" != *".neon.tech/borrower?"* || "$DATABASE_URL" != *"sslmode=require"* || "$DATABASE_URL" == *"-pooler."* || "$DATABASE_URL" == *$'\n'* ]]; then
  echo "Use a direct Neon PostgreSQL URL with sslmode=require in .env.neon."
  exit 1
fi
export DATABASE_URL
exec bash scripts/dev-full.sh
