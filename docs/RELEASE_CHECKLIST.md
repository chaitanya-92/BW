# Release acceptance checklist

The goal is a reliable MCA demonstration, not a certified lending product.

## One-command PostgreSQL demonstration

Use Node 22, Python 3.12, Docker Desktop. From the BW root, run npm ci, then npm run dev:postgres. This starts the existing local database, waits for PostgreSQL readiness, runs migrations, checks Django and starts both servers. The existing SQLite database is untouched. To use SQLite instead, run npm run dev:full.

## Release gates

- npm ci and check:dependencies must resolve the pinned patched PostCSS from Next.js itself; do not ignore npm audit findings.
- Django migration consistency, tests, production build, UI and PostgreSQL integration workflows must pass for the release commit.
- Verify actual desktop and mobile rendering; use fictional accounts only.
- Register, sign out, sign in, and load a persona. Verify each assessment branch, result and historical snapshot.
- Compare and save a lender offer; compare multiple lenders; run a stress simulation; download a report; revisit and delete a record.
- Verify calculator zero-interest, prepayment and CSV; analyze a fictional PDF; review glossary, roadmap and negotiation.
- Staff account: check protected admin navigation, rule publishing, question editing and demo management. Ordinary accounts must receive 403 for staff APIs.
- Confirm browser print and downloadable PDF. Capture current UI screenshots for final PPT.
- Do not publish financial records, credentials, or screenshots containing real data.

## Production gate

Use DEPLOYMENT.md. Obtain an approved hosting account, budget and dedicated database; set exact allowed hosts and HTTPS origins; never reuse local credentials. Verify health against the live database. Public deployment is not a substitute for local acceptance or a security review.

## Known limits

Project-specific financial heuristics and readiness index are educational and unvalidated. Multi-offer and roadmap state are temporary, scanned PDF OCR is not supported, question schema changes are intentionally restricted, and exact original prototype parity is not certified. No lender connection or regulated advice is provided.

## Final presentation and evidence

The PostgreSQL integration workflow captures real screens from a fictional borrower and staff session and generates an editable PowerPoint after both browser tests pass. Open the successful Backend and integration run in GitHub Actions and download `borrower-release-evidence`. The ZIP contains the final PowerPoint, screenshots and sample assessment PDF. Artifacts expire after 14 days; download before then. No examiner-specific feedback has been supplied beyond the final-presentation requirements.

Rule publishing uses the validated staff API for caps, rate bands and threshold parameters, with version conflict checking. Django Admin exposes stored rule versions as read-only. Current and proposed FOIR appear in results and PDF reports.
