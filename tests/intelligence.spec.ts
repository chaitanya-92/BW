import { expect, test } from "./authenticated-fixture";

test("borrower navigation hides administration and exposes tools", async ({ page }) => {
  await page.goto("/dashboard");
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" });
  await expect(sidebar.getByRole("link", { name: "Admin overview" })).toHaveCount(0);
  await expect(sidebar.getByRole("link", { name: "What-if simulator" })).toBeVisible();
  await page.goto("/glossary");
  await page.getByRole("searchbox", { name: "Search financial terms" }).fill("FOIR");
  await expect(page.locator("summary", { hasText: "FOIR" })).toBeVisible();
});
test("scenario controls use shared backend without saving", async ({ page }) => {
  const result = {
    normalizedIncome: 55000,
    safeAmount: 400000,
    safeEmi: 16000,
    requestedEmi: 10000,
    assumedRate: 12,
    verdict: "Borrow",
    reason: "Within ceiling",
    explanation: {
      foirHeadroom: 16000,
      cashFlowHeadroom: 21000,
      limitingFactor: "FOIR",
      residualAfterEmi: 17000,
    },
  };
  await page.route("**/api/assessments", (route) =>
    route.fulfill({ status: 401, json: { detail: "Guest" } }),
  );
  await page.route("**/api/csrf", (route) => route.fulfill({ json: { csrfToken: "test" } }));
  await page.route("**/api/simulate", (route) => {
    const body = route.request().postDataJSON();
    return route.fulfill({
      json: {
        baseline: result,
        scenario: {
          ...result,
          safeEmi: body.scenario.incomeDrop ? 8000 : 16000,
          verdict: body.scenario.incomeDrop ? "Borrow less" : "Borrow",
        },
        ruleVersion: 2,
        disclaimer: "Illustrative",
      },
    });
  });
  await page.goto("/stress");
  await page.getByRole("button", { name: "Load demo profile" }).click();
  await page.getByRole("button", { name: "Income −30%" }).click();
  await expect(page.getByRole("heading", { name: "Scenario outcome" })).toBeVisible();
  await expect(page.locator(".bi-metric-grid")).toContainText("Borrow less");
});
