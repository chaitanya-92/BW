import { expect, test } from "@playwright/test";

test("borrower cards select meaningful sample profile data", async ({ page }) => {
  await page.goto("/");
  const explorer = page.getByTestId("borrower-spotlight");
  const gig = explorer.getByRole("button", { name: /Gig worker/ });
  await gig.click();
  await expect(gig).toHaveAttribute("aria-pressed", "true");
  await expect(explorer.getByRole("heading", { name: "Gig worker" })).toBeVisible();
  await expect(explorer.locator(".bc-persona-detail")).toContainText("₹32,000");
  await expect(explorer.locator(".bc-persona-detail")).toContainText("₹10,500");
  await expect(explorer.getByRole("link", { name: "Start your assessment" })).toHaveAttribute(
    "href",
    "/assessment",
  );
  await expect(page.locator("#demo .circular-carousel")).toHaveCount(0);
});

test("borrower profile cards stay within the mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const explorer = page.getByTestId("borrower-spotlight");
  await expect(explorer).toBeVisible();
  expect(await explorer.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});
