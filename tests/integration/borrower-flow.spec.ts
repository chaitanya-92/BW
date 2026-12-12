import { expect, test, type Page } from "@playwright/test";

async function capture(page: Page, name: string) {
  if (process.env.BC_CAPTURE === "1")
    await page.screenshot({ path: "release-evidence/" + name + ".png", animations: "disabled" });
}

test.skip(process.env.BC_INTEGRATION !== "1", "Requires a running Django backend");

test("register, load demo, generate result, save and reopen history", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const email = "demo-" + Date.now() + "@example.com";
  const password = "A-strong-demo-pass-92!";
  await page.goto("/");
  await page.locator(".bc-hero").waitFor();
  await capture(page, "01-landing");
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Demo Borrower");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Register", exact: true }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.getByTestId("borrower-dashboard").waitFor();
  await capture(page, "02-dashboard");
  await page.goto("/personas");
  await page
    .getByRole("button", { name: /Load persona/ })
    .first()
    .click();
  await expect(page).toHaveURL(/assessment/);
  await expect(page.getByRole("combobox", { name: "Loan purpose" })).toBeVisible();
  await capture(page, "03-assessment");
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: /Continue/ }).click();
  }
  await page.getByRole("button", { name: "Generate results" }).click();
  await expect(page.getByTestId("assessment-result")).toBeVisible();
  await expect(page.getByText("Saved to your account.", { exact: false })).toBeVisible();
  await capture(page, "04-results");
  await page.getByTestId("readiness-card").scrollIntoViewIfNeeded();
  await capture(page, "05-readiness");
  await page.goto("/offers");
  await page.getByRole("button", { name: "Compare offer" }).click();
  await expect(page.getByTestId("offer-result")).toBeVisible();
  await expect(page.getByText("Comparison saved to your assessment.")).toBeVisible();
  await capture(page, "06-offer");
  await page.goto("/stress");
  await expect(page.getByRole("heading", { name: "Scenario outcome" })).toBeVisible();
  await page.getByRole("button", { name: "Income −30%" }).click();
  await expect(page.locator(".bi-metric-grid")).toContainText("Safe EMI change");
  await capture(page, "07-stress");
  await page.goto("/multi-offers");
  await page.getByLabel("Principal (₹)", { exact: true }).fill("450000");
  await page.getByLabel("Tenure (months)", { exact: true }).fill("36");
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Add lender", exact: true }).click();
  const names = ["Lender A", "Lender B", "Lender C", "Lender D", "Lender E"],
    rates = ["11.5", "12", "13.5", "15.5", "18"],
    fees = ["6000", "0", "3000", "4500", "8000"];
  for (let i = 0; i < 5; i++) {
    await page.getByLabel("Lender name", { exact: true }).nth(i).fill(names[i]);
    await page.getByLabel("Annual rate (%)", { exact: true }).nth(i).fill(rates[i]);
    await page.getByLabel("Upfront fee (₹)", { exact: true }).nth(i).fill(fees[i]);
  }
  await expect(page.getByRole("button", { name: "Compare lenders", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Compare lenders", exact: true }).click();
  await expect(page.getByTestId("multi-offer-result")).toContainText("Modeled APR");
  await expect(page.getByTestId("multi-offer-result").locator("tbody tr")).toHaveCount(5);
  await expect(page.getByTestId("multi-offer-result").locator(".bi-offer-hero")).toContainText(
    "Lender B",
  );
  await expect(page.getByTestId("multi-offer-result").locator(".bi-offer-hero")).toContainText(
    "Not assessed",
  );
  await page.getByTestId("multi-offer-result").scrollIntoViewIfNeeded();
  await capture(page, "08-compare");
  await expect(page).toHaveURL(/comparison=\d+/);
  await page.reload();
  await expect(page.getByTestId("multi-offer-result").locator(".bi-offer-hero")).toContainText(
    "Lender B",
  );
  await page.goto("/reports");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).first().click();
  const report = await download;
  expect(report.suggestedFilename()).toMatch(/borrower-assessment-\d+\.pdf/);
  if (process.env.BC_CAPTURE === "1") await report.saveAs("release-evidence/sample-assessment.pdf");
  await capture(page, "09-reports");
  await page.goto("/history");
  await expect(page.getByRole("link", { name: "View", exact: true })).toHaveCount(1);
  await page.getByRole("link", { name: "View", exact: true }).click();
  await expect(page.getByTestId("assessment-result")).toBeVisible();
  await page.goto("/calculator");
  await page.getByRole("heading", { name: "Amortization schedule" }).waitFor();
  await capture(page, "10-calculator");
  await page.goto("/documents");
  await page.locator('input[type="file"]').setInputFiles([
    { name: "Lender-A.pdf", mimeType: "application/pdf", buffer: samplePdf(11.5, 6000) },
    { name: "Lender-B.pdf", mimeType: "application/pdf", buffer: samplePdf(12, 0) },
  ]);
  await expect(page.getByRole("link", { name: "Download PDF" })).toHaveCount(2);
  await page.reload();
  await expect(page.getByRole("link", { name: "Download PDF" })).toHaveCount(2);
  await page.getByRole("button", { name: "Review & transfer all 2 offers" }).click();
  await page
    .getByRole("dialog", { name: "Review and transfer all offers?" })
    .getByRole("button", { name: "Confirm & compare offers" })
    .click();
  await expect(page).toHaveURL(/multi-offers/);
  await expect(page.getByLabel("Lender name", { exact: true })).toHaveCount(2);
  await page.getByRole("button", { name: "Compare lenders", exact: true }).click();
  await expect(page.getByTestId("multi-offer-result")).toBeVisible();
  await page.goto("/documents");
  await page.getByRole("button", { name: "Load fictional example" }).click();
  await expect(page.getByTestId("document-findings")).toContainText("300,000");
  await capture(page, "11-document");
  await page.goto("/negotiation");
  await expect(page.getByRole("heading", { name: "Questions to ask your lender" })).toBeVisible();
  await capture(page, "12-negotiation");
  await page.goto("/roadmap");
  await expect(page.getByRole("heading", { name: "Readiness milestones" })).toBeVisible();
  await capture(page, "13-roadmap");
  await page.goto("/saved-offers");
  await expect(page.getByRole("button", { name: "Delete", exact: true })).toHaveCount(1);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Delete saved offer?" })
    .getByRole("button", { name: "Delete offer" })
    .click();
  await expect(page.getByText("No saved offers.", { exact: false })).toBeVisible();
  await page.goto("/admin/rules");
  await expect(page).toHaveURL(/dashboard/);
  await page.getByRole("button", { name: "Open profile" }).click();
  await page.getByRole("menuitem", { name: "Sign out", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Sign out?" })
    .getByRole("button", { name: "Sign out", exact: true })
    .click();
  await expect(page).toHaveURL(/login/);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.goto("/history");
  await expect(page.getByRole("link", { name: "View", exact: true })).toHaveCount(1);
});

function samplePdf(rate = 12, fee = 0) {
  const stream =
    "BT /F1 12 Tf 50 700 Td (Loan amount: INR 300,000) Tj 0 -20 Td (Annual interest rate: " +
    rate +
    "%) Tj 0 -20 Td (Loan tenure: 36 months) Tj 0 -20 Td (Processing fee: INR " +
    fee +
    ") Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + Buffer.byteLength(stream) + " >>\nstream\n" + stream + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  });
  const xref = Buffer.byteLength(pdf);
  pdf +=
    "xref\n0 6\n0000000000 65535 f \n" +
    offsets
      .slice(1)
      .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
      .join("") +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
    xref +
    "\n%%EOF\n";
  return Buffer.from(pdf);
}
