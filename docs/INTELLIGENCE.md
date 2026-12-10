# Financial intelligence modules

- Readiness index: four transparent weighted indicators, input coverage, distress flag. It is an unvalidated educational index, not a credit score.
- Scenario engine: POST /api/simulate/ accepts exactly one owned assessment or validated guest inputs plus bounded shocks. Recalculates both sides using the selected rule version and current engine without saving records. Historic result snapshots remain unchanged.
- Multi-offer comparison: POST /api/offers/multi/ compares 2–5 rates and upfront fees for a common amount and tenure. Temporary results; save individual offers using the original offer tool.
- Negotiation checklist and 30-day/3/6/12-month roadmap: contextual educational prompts; checklist state is temporary.
- Document analyzer: PDF.js extracts text locally in a browser worker, max 5 MB and 12 pages, with a timeout. No OCR or server upload; pattern matching requires manual confirmation.
- Staff workspace: staff entry is in the avatar menu; backend endpoints retain staff-only authorization.
- PDF assessment report includes the readiness index and contextual questions.
- Security: login/register throttle, existing cookie auth and CSRF, API ownership tests. Review production dependency audit, privacy and deployment before real borrower use.

Run npm install, then npm run dev:full. The frontend predev/prebuild scripts copy a matching PDF.js worker from the installed package.

Report library regenerates PDFs from saved assessment snapshots. Staff can create, edit and deactivate fictional demo personas, validated by the assessment serializer. Multi-offer modeled APR uses net proceeds after entered upfront fees. The dependency audit workflow reports vulnerabilities without automatically applying breaking updates.

Security remediation: targeted patched DRF version and Next.js PostCSS override in response to the audit. Confirm updated dependency audit and regression tests before public deployment.
