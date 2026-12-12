# Neon PostgreSQL demonstration

Dedicated project: Borrowers-Copilot (PostgreSQL 16, Singapore, main branch, borrower database).
Console: https://console.neon.tech/app/projects/lingering-feather-29684221

1. In Neon Console, Connect, select main / borrower / borrower_owner. Disable pooling for this local migration and demonstration. Copy the direct PostgreSQL URI with sslmode=require.
2. Stop the current local server. Run npm ci if dependencies are not installed, then npm run dev:neon. Paste the URI into the hidden prompt. Django applies the committed migrations before starting both servers.
3. Register a fictional borrower, complete an assessment, open Neon Tables and inspect borrowing_assessment and borrowing_assessmentresult. Guest assessments are not saved.
4. For staff access, export DATABASE_URL securely in a separate terminal and run backend/.venv/bin/python backend/manage.py createsuperuser.
5. Never commit the URL or put it in a NEXT_PUBLIC variable. Existing SQLite and Docker records remain separate. Do not use real financial details for demonstration.

Django remains the sole authentication and data API provider. No Neon Auth or public Data API is needed.
For production, use a separate restricted runtime role and pooled connections, with direct owner connections reserved for migrations.
