import { expect, test } from "@playwright/test";

test.skip(process.env.BC_INTEGRATION !== "1", "Requires a running Django backend");

test("register, load demo, generate result, save and reopen history", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Demo Borrower");
  await page.getByLabel("Email", { exact: true }).fill("demo-" + Date.now() + "@example.com");
  await page.getByLabel("Password", { exact: true }).fill("A-strong-demo-pass-92!");
  await page.getByRole("button", { name: "Register", exact: true }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.goto("/personas");
  await page
    .getByRole("button", { name: /Load persona/ })
    .first()
    .click();
  await expect(page).toHaveURL(/assessment/);
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: /Continue/ }).click();
  }
  await page.getByRole("button", { name: "Generate results" }).click();
  await expect(page.getByTestId("assessment-result")).toBeVisible();
  await expect(page.getByText("Saved to your account.", { exact: false })).toBeVisible();
  await page.goto("/offers");
  await page.getByRole("button", { name: "Compare offer" }).click();
  await expect(page.getByTestId("offer-result")).toBeVisible();
  await expect(page.getByText("Comparison saved to your assessment.")).toBeVisible();
  await page.goto("/stress");
  await expect(page.getByRole("heading", { name: "Scenario outcome" })).toBeVisible();
  await page.getByRole("button", { name: "Income −30%" }).click();
  await expect(page.locator(".bi-metric-grid")).toContainText("Safe EMI change");
  await page.goto("/multi-offers");
  await expect(page.getByRole("button", { name: "Compare lenders", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Compare lenders", exact: true }).click();
  await expect(page.getByTestId("multi-offer-result")).toContainText("Modeled APR");
  await page.goto("/reports");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).first().click();
  expect((await download).suggestedFilename()).toMatch(/borrower-assessment-\d+\.pdf/);
  await page.goto("/history");
  await expect(page.getByRole("link", { name: "View", exact: true })).toHaveCount(1);
  await page.getByRole("link", { name: "View", exact: true }).click();
  await expect(page.getByTestId("assessment-result")).toBeVisible();
});
