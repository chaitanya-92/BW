#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
if [ -e .env.neon ] || [ -L .env.neon ]; then
  echo ".env.neon already exists. Keeping your existing credentials."
  exit 0
fi
# Authenticate locally, then capture the direct connection URI without printing it.
npx --yes neonctl@latest auth
uri="$(npx --yes neonctl@latest connection-string main --project-id lingering-feather-29684221 --database-name borrower --role-name borrower_owner)"
uri="$(printf '%s' "$uri" | node scripts/neon-url.mjs --stdin)"
(set -o noclobber; printf 'DATABASE_URL=%s\n' "$uri" > .env.neon)
chmod 600 .env.neon
unset uri
echo "Created private .env.neon. Run npm run dev:neon."
