import { expect, test, type Page } from "@playwright/test";

async function capture(page: Page, name: string) {
  if (process.env.BC_CAPTURE === "1")
    await page.screenshot({ path: "release-evidence/" + name + ".png", animations: "disabled" });
}

test.skip(process.env.BC_INTEGRATION !== "1", "Requires a running Django backend");

test("register, load demo, generate result, save and reopen history", async ({ page }) => {
  test.setTimeout(120000);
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
  await expect(page.getByRole("button", { name: "Compare lenders", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Compare lenders", exact: true }).click();
  await expect(page.getByTestId("multi-offer-result")).toContainText("Modeled APR");
  await page.getByTestId("multi-offer-result").scrollIntoViewIfNeeded();
  await capture(page, "08-compare");
  await page.getByRole("button", { name: "Load 5 demo offers" }).click();
  await page.getByRole("button", { name: "Compare lenders", exact: true }).click();
  await expect(page.getByTestId("multi-offer-result")).toContainText("Demo lender B");
  await expect(page.getByTestId("multi-offer-result").locator("tbody tr")).toHaveCount(5);
  await expect(page.getByTestId("multi-offer-result").locator(".bi-offer-hero")).toContainText(
    "Demo lender B",
  );
  await expect(page.getByRole("heading", { name: "Negotiation desk" })).toBeVisible();
  await expect(page).toHaveURL(/comparison=\d+/);
  await page.reload();
  await expect(page.getByTestId("multi-offer-result").locator(".bi-offer-hero")).toContainText(
    "Demo lender B",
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
