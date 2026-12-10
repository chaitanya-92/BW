# Borrower's Copilot

MCA mini-project · Next.js, React, TypeScript, Tailwind CSS, DaisyUI, Motion and Munnicato's Botanical Light design system. Django REST Framework calculates indicative loan results; JWT authentication and database-backed history are supported.

## Local setup

Requirements: Node.js 22, npm, Python 3.11+ and curl. From the repository root:

```sh
npm install
npm run dev:full
```

Open http://localhost:3000. The script creates a Python virtual environment, installs dependencies, applies migrations (including example personas), starts Django on port 8000 and launches Next.js on port 3000. Stop both with Control+C. The default local database is SQLite for portability.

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

The rate bands are project heuristics, not live quotes. The Python engine adapts the original TypeScript rules; exact parity of all original optional questions and confidence rules has not been established. Question management is still source-based. The lender offer tool compares same-amount, same-tenure repayments against the assessment's indicative benchmark and saves comparisons for signed-in users. Saved offers can be inspected in Django Admin; a borrower-facing saved offer listing is not yet implemented. The full nine-entity SRS schema is not yet present; assessment answers/results are stored as JSON and questions remain source-based. Browser printing provides PDF output; a dedicated PDF generator is not present. Do not treat this application as a production lending decision or as fully security-audited.

For production configure DJANGO_DEBUG=0, a strong DJANGO_SECRET_KEY, DJANGO_ALLOWED_HOSTS, DJANGO_CSRF_ORIGINS, DATABASE_URL, BC_BACKEND_URL and NEXT_PUBLIC_BC_DJANGO_ADMIN_URL. Deploy Django behind HTTPS and serve static admin assets. No hosting has been provisioned.

Design reference: https://github.com/chaitanya-92/Munnicato
Original business rules: https://github.com/chaitanya-92/Borrower-Copilot
