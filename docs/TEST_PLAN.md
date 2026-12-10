# Borrower's Copilot — test plan and procedures

Scope: MCA mini-project, SRS v1.0. Use fictional borrower inputs, never real financial records. Environment: Node 22, Python 3.12, Django/DRF, PostgreSQL 16 and Chromium. Local SQLite is for convenience only.

## Acceptance criteria and cases

| ID | Input / precondition | Procedure | Expected output |
| --- | --- | --- | --- |
| TC-01 | New demo email, strong password | Register, sign out, sign in | Account created, correct profile, cookie session |
| TC-02 | Invalid password | Sign in with wrong credentials | 401, readable error |
| TC-03 | Salaried sample: 55k income, 6k existing EMI, 22k expenses | Submit assessment | Safe EMI INR 16,000, rate 10.5–14.5% with unknown score |
| TC-04 | Self-employed: 130k cash, 95k monthly documented income | Submit self-employed branch | Normalized income 95k |
| TC-05 | Gig 22k–35k | Submit branch | Normalized income 28,500 |
| TC-06 | All three distress indicators true | Submit otherwise valid inputs | Don't borrow; recommended amount zero |
| TC-07 | One distress indicator true | Submit affordable loan | No automatic distress override |
| TC-08 | INR 120k at 0%, 12 months | Calculator | INR 10,000 EMI |
| TC-09 | Negative requested principal | Submit | Client or server validation rejects |
| TC-10 | Two distinct accounts | Try to fetch another user's assessment or offer | 404 or forbidden; no data disclosed |
| TC-11 | Borrower without staff permission | Visit admin APIs | 403 |
| TC-12 | Staff edits optional question label/help | Save, open questionnaire | Revised active definition appears |
| TC-13 | Staff disables required question | Submit | Rejected; calculation inputs protected |
| TC-14 | Staff changes FOIR caps | Publish rule version | New version used for future assessments; old result unchanged |
| TC-15 | Saved assessment, offered rate 20% | Compare and reopen saved offers | Comparison persisted, cost visible |
| TC-16 | Saved result | Download PDF | Valid PDF includes assessment, verdict, financial estimates and assumptions |
| TC-17 | Fixed-rate loan, positive extra repayment | Open calculator, change extra monthly payment | Reduced interest and tenure; valid CSV schedule |
| TC-18 | Mobile viewport | Open assessment and dropdown, select with keyboard | Visible text, no overlap, keyboard works |
| TC-19 | Sidebar / dock preferences | Apply and refresh | Navigation preference persists |
| TC-20 | Existing records before migration | Apply migrations, reopen records | Old snapshots preserved, normalized rows linked |

## Procedures

1. Start PostgreSQL and the app following README. Run backend checks, migration consistency check and tests.
2. Run frontend type check, production build and Playwright. For integration, launch Django on port 8000, then set BC_INTEGRATION=1 when executing tests/integration.
3. Record actual result, pass/fail, date, commit and evidence for each manual case. Do not label unexecuted manual cases as passed.
4. Retest failures and verify regressions. Obtain current UI screenshots after running the latest build.

Automated CI: https://github.com/chaitanya-92/BW/actions
