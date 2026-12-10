# Borrower's Copilot — system design and user guide

## Purpose
A borrower-first educational loan self-assessment platform. Separate lender-side estimate from borrower-safe capacity, explain assumptions, support stress tests and negotiation. Not a credit bureau, lender, or loan approval service.

## Architecture
Next.js / React / Tailwind / DaisyUI / Motion (browser UI) → same-origin Next.js API proxy → Django REST Framework (JWT-cookie authentication, CSRF, validation, calculation engine) → Django ORM / PostgreSQL. Local SQLite is supported.

## Flow
Register/sign in or use guest → loan details → borrower profile → adaptive income and obligations → review → validate inputs → normalize income → compute FOIR and cash-flow ceilings → select indicative rate band → calculate EMI/APR, stress and tenure comparison → verdict and explanations → PDF or lender offer → save/reopen history for authenticated borrowers.

## Database
User (Django auth) one-to-one BorrowerProfile; User one-to-many Assessment; Assessment one-to-many AssessmentAnswer referencing QuestionDefinition; Assessment one-to-one AssessmentResult referencing RuleSet; Assessment one-to-many LenderOffer; DemoPersona stores reusable answer sets. JSON snapshots preserve historical results. Guest results are not persisted server-side.

## Modules
Overview, adaptive assessment, results, calculator / amortization, offers, saved offers, history, demo personas, settings, staff rule management, question management and aggregate reports. Django Admin manages users and demo personas. Required engine question keys are protected.

## Business rules
Safe/lender FOIR: salaried 40/55, self-employed 35/50, gig 30/40 percent. Safe EMI is min(adjusted FOIR headroom, cash flow after essential expenses, existing EMI and 10% safety buffer). Distress override needs all three signals. Unknown credit is not zero. Committed co-income only. Documented self-employment monthly income takes priority. Secured routing requires collateral >= twice requested amount and request > INR 5 lakh; 9–11% rate band only for qualifying LAP with LTV <=40%. Rate and FOIR estimates are educational heuristics. Stress defaults are 15% income reduction and 2 percentage point rate rise.

## Demo procedure
Start app; register a fictional account; load a persona; review adaptive fields; generate results; download PDF; compare and save an offer; revisit history; change calculator prepayment; use staff account for rules/questions. Take final screenshots from the actual current build.

## Known limitations
No actual lender integrations, live rates or credit bureau; no regulatory certification. Original prototype used an annual ITR field, while this interface explicitly uses monthly documented income. Exact parity of all optional-question confidence and rounding semantics is not certified. Admin may edit supported definitions, not arbitrary engine fields. Production hosting requires approved account, database, environment variables and security checks. See DEPLOYMENT.md and TEST_PLAN.md.
