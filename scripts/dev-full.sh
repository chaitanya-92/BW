#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Django 5.2 supports Python 3.10+, but this project targets 3.11–3.13.
supported_python() {
  "$1" -c 'import sys; sys.exit(not ((3, 11) <= sys.version_info[:2] <= (3, 13)))' >/dev/null 2>&1
}

venv=backend/.venv
python="$venv/bin/python"
if ! supported_python "$python"; then
  selected=""
  candidates=()
  if [ -n "${BC_PYTHON:-}" ]; then
    candidates+=("$BC_PYTHON")
  fi
  for name in python3.12 python3.13 python3.11 python3; do
    if command -v "$name" >/dev/null 2>&1; then
      candidates+=("$(command -v "$name")")
    fi
  done
  if command -v brew >/dev/null 2>&1; then
    for version in 3.12 3.13 3.11; do
      if prefix="$(brew --prefix "python@$version" 2>/dev/null)"; then
        candidates+=("$prefix/bin/python$version")
      fi
    done
  fi
  for candidate in "${candidates[@]}"; do
    if [ -x "$candidate" ] && supported_python "$candidate"; then
      selected="$candidate"
      break
    fi
  done
  if [ -z "$selected" ]; then
    echo "Python 3.11, 3.12 or 3.13 is required. Python 3.12 is recommended."
    echo "On macOS with Homebrew: brew install python@3.12"
    echo "Then run npm run dev:full again."
    echo "You may also set BC_PYTHON to the full path of a supported Python executable."
    exit 1
  fi
  if [ -e "$venv" ] || [ -L "$venv" ]; then
    if [ -L "$venv" ] || [ ! -f "$venv/pyvenv.cfg" ]; then
      echo "$venv is not a recognized Python virtual environment. Move it aside manually."
      exit 1
    fi
    backup="$venv.backup.$(date +%Y%m%d%H%M%S).$$"
    echo "Moving incompatible virtual environment to $backup"
    mv "$venv" "$backup"
  fi
  echo "Creating virtual environment with $selected"
  "$selected" -m venv "$venv"
  "$python" -m pip install --upgrade pip
fi

echo "Backend Python: $("$python" --version)"
"$python" -m pip install -r backend/requirements.txt
"$python" backend/manage.py migrate --noinput
"$python" backend/manage.py check
"$python" backend/manage.py runserver 127.0.0.1:8000 --noreload &
backend_pid=$!
trap 'kill "$backend_pid" 2>/dev/null || true' EXIT
for attempt in $(seq 1 30); do
  if ! kill -0 "$backend_pid" 2>/dev/null; then
    echo "Django failed to start. Check the backend output above."
    exit 1
  fi
  if curl -fsS http://127.0.0.1:8000/api/health/ >/dev/null 2>&1; then break; fi
  sleep 1
done
if ! curl -fsS http://127.0.0.1:8000/api/health/ >/dev/null; then
  echo "Django did not pass its health check. Next.js was not started."
  exit 1
fi
echo "Django is ready at http://127.0.0.1:8000/api/health/"
npm run dev
