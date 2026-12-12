# Borrower's Copilot

MCA mini-project · Next.js, React, TypeScript, Tailwind CSS, DaisyUI, Motion and Munnicato's Botanical Light design system. Django REST Framework calculates indicative loan results; JWT authentication and database-backed history are supported.

## Local setup

Requirements: Node.js 22, npm, Python 3.11–3.13 (3.12 recommended) and curl. From the repository root:

```sh
npm install
npm run dev:full
```

Open http://localhost:3000. The script creates a Python virtual environment, installs dependencies, applies migrations (including example personas), starts Django on port 8000 and launches Next.js on port 3000. Stop both with Control+C. The default local database is SQLite for portability.

### Python compatibility on macOS

If pip reports no matching distribution for Django 5.2, your existing virtual environment may be using an old Python interpreter. Install a supported interpreter with `brew install python@3.12`, then rerun `npm run dev:full`. The script finds a compatible Python, backs up an incompatible virtual environment and creates a new one without touching the SQLite database or project source. Set `BC_PYTHON` to a supported executable's full path if needed.

A Next.js API response of 503 usually means Django is unavailable. Check `http://127.0.0.1:8000/api/health/` and start the complete application rather than only `npm run dev`.

## PostgreSQL

For the PostgreSQL configuration described in the project SRS, start Docker and run:

```sh
docker compose up -d db
export DATABASE_URL=postgresql://borrower:local-dev-only@127.0.0.1:5432/borrower
npm run dev:full
```

These database credentials are local-only. Do not use them for production.

## Administrator

After running migrations, create a local admin from another terminal:

```sh
backend/.venv/bin/python backend/manage.py createsuperuser
```

Set the username to the email address you intend to use in the web application. Use the same DATABASE_URL if using PostgreSQL. Django Admin is at http://127.0.0.1:8000/admin/. The Next.js admin screens require a staff account. No default passwords are provided.

## Demonstration

1. Register or use the application as a guest.
2. Choose an example persona or complete the four-step questionnaire.
3. Generate results using the Django API: verdict, indicative affordability, EMI, rate/APR range, stress testing and tenure comparison.
4. Print the result or save it as PDF using the browser.
5. Sign in to save and reopen assessments. Guest results are temporary in the browser tab.
6. Administrators can publish a new FOIR rule version, view aggregate reports and manage sample personas through Django Admin.

## Verification

```sh
npm run format
npm run typecheck
npm run build
backend/.venv/bin/python backend/manage.py test borrowing
```

GitHub Actions includes a PostgreSQL integration job. Run browser tests using the repository's Playwright configuration.

## Limitations and deployment

The rate bands are project heuristics, not live quotes. The Python engine adapts the original TypeScript rules; exact parity of all original optional questions and confidence rules has not been established. Question labels, help text and optional visibility are now database-managed; engine keys and required branches are protected. The lender offer tool compares same-amount, same-tenure repayments against the assessment's indicative benchmark and saves comparisons for signed-in users. Saved offers are available in the borrower workspace. All nine SRS entities are represented through Django models (Django User plus eight project models); JSON snapshots remain for historical compatibility. Server-generated PDF assessment reports and browser print output are available. Do not treat this application as a production lending decision or as fully security-audited.

For production configure DJANGO_DEBUG=0, a strong DJANGO_SECRET_KEY, DJANGO_ALLOWED_HOSTS, DJANGO_CSRF_ORIGINS, DATABASE_URL, BC_BACKEND_URL and NEXT_PUBLIC_BC_DJANGO_ADMIN_URL. Deploy Django behind HTTPS and serve static admin assets. See docs/DEPLOYMENT.md and render.yaml. Hosting has not been provisioned for this repository.

Design reference: https://github.com/chaitanya-92/Munnicato
Original business rules: https://github.com/chaitanya-92/Borrower-Copilot

## Final demonstration

With Docker Desktop running, use `npm ci` followed by `npm run dev:postgres` to run the SRS PostgreSQL configuration. See [release checklist](docs/RELEASE_CHECKLIST.md) for acceptance and [intelligence modules](docs/INTELLIGENCE.md) for feature limitations. The health endpoint checks database connectivity.

## Cloud PostgreSQL (Neon)

Run `npm run setup:neon` once to create a private `.env.neon` file, then `npm run dev:neon`. See [Neon setup](docs/NEON.md). Local data is not automatically transferred.
