#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
DATABASE_URL="$(node scripts/neon-url.mjs)"
export DATABASE_URL
exec bash scripts/dev-full.sh
