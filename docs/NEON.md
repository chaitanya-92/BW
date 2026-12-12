# Neon PostgreSQL demonstration

Dedicated project: Borrowers-Copilot (PostgreSQL 16, Singapore, main branch, borrower database).
Console: https://console.neon.tech/app/projects/lingering-feather-29684221

Run once: `npm run setup:neon`. Sign into Neon in your browser when requested. The setup command retrieves the direct connection URL and creates a private, gitignored .env.neon file with permission 600. Existing files are never overwritten.

Then stop any running local server and run `npm run dev:neon`. The startup script reads DATABASE_URL from .env.neon without executing the file and applies Django migrations before starting both servers. No Docker or repeated credential entry is needed.

If CLI authentication is unavailable, manually create .env.neon with a single DATABASE_URL= line using the connection string from the Neon Console (main / borrower / borrower_owner). Both pooled and direct URLs are accepted, including quoted URLs or the copied psql command. The startup normalizes pooled URLs to direct SSL connections for migrations.

Register a fictional borrower, complete an assessment, open Neon Tables and inspect borrowing_assessment and borrowing_assessmentresult. Guest assessments are not saved.

For staff access, use a separate terminal with the same database environment and run backend/.venv/bin/python backend/manage.py createsuperuser.

Never commit .env.neon, print the URL, or put credentials in NEXT_PUBLIC variables. Existing SQLite and Docker records remain separate. Use fictional data during the demonstration. Django remains the sole authentication and data API provider. For production, use restricted runtime credentials and direct owner connections reserved for migrations.
