# Deployment checklist

Target: separate BW project on Vercel (Next.js), separate Render Django web service and PostgreSQL. Do not repoint the original Borrower-Copilot deployment. No paid infrastructure is provisioned by these files.

1. Connect the BW repository to a new Render Blueprint using render.yaml. Review account, plan availability, billing, region and database lifetime before approval. Set DJANGO_ALLOWED_HOSTS to the new backend hostname and DJANGO_CSRF_ORIGINS to the exact approved frontend HTTPS origin (include backend origin for Django Admin).
2. Verify /api/health/ returns 200 over HTTPS. Create a staff account using a secure shell, never store credentials in Git.
3. Import BW as a separate Next.js project on Vercel. Set BC_BACKEND_URL to the backend HTTPS origin and NEXT_PUBLIC_BC_DJANGO_ADMIN_URL to its /admin/ URL. Redeploy.
4. Use fictional test profiles: registration, login, assessment, history, PDF download, offer comparison, authorization failure on another user's records. Verify secure cookies and CSRF. Check logs for errors without storing financial payloads.
5. Confirm retention/deletion, database backups and restoration before real users. Free databases may expire and are not suitable for durable production records. Restrict demonstration access until security review is complete.

Local PostgreSQL: docker compose up -d db; export DATABASE_URL=postgresql://borrower:local-dev-only@127.0.0.1:5432/borrower; npm run dev:full.
