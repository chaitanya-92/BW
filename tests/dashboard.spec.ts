import { expect, test } from "./authenticated-fixture";

test("dashboard shows honest empty states and a working repayment estimate", async ({ page }) => {
  await page.route("**/api/assessments", (route) => route.fulfill({ json: [] }));
  await page.goto("/dashboard");
  const dashboard = page.getByTestId("borrower-dashboard");
  await expect(dashboard.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
  await expect(dashboard.getByText("No saved assessments yet")).toBeVisible();
  await expect(dashboard.getByLabel("Unavailable", { exact: true })).toHaveCount(2);
  await expect(dashboard.getByRole("link", { name: "Upload PDFs" })).toHaveAttribute(
    "href",
    "/documents",
  );
  await dashboard.getByLabel("Loan amount (₹)", { exact: true }).fill("120000");
  await dashboard.getByLabel("Annual interest (%)", { exact: true }).fill("0");
  await dashboard.getByLabel("Tenure (months)", { exact: true }).fill("12");
  await expect(dashboard.getByTestId("dashboard-emi")).toHaveText("₹10,000");
  await dashboard.getByLabel("Tenure (months)", { exact: true }).fill("0");
  await expect(dashboard.getByRole("alert")).toBeVisible();
  await expect(dashboard.getByTestId("dashboard-emi")).toHaveCount(0);
  await dashboard.getByRole("link", { name: "Start assessment", exact: true }).click();
  await expect(page.getByRole("heading", { name: "New assessment", exact: true })).toBeVisible();
});

test("dashboard fits a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await expect(page.getByTestId("borrower-dashboard")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
});
