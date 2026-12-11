import { test, expect } from "@playwright/test";
test("landing uses concise copy without redundant interaction instructions", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".bc-landing")).toBeVisible();
  for (const phrase of [
    "Use the circular term selector",
    "Swipe or scroll horizontally to explore all features",
    "Explore financial terms using the circular selector",
    "Select any stage to learn more",
    "Illustrative interface",
  ]) {
    await expect(page.getByText(phrase, { exact: false })).toHaveCount(0);
  }
  await expect(page.getByRole("button", { name: "Next features" })).toBeVisible();
  await expect(page.getByText("6 tools · Illustrative examples", { exact: true })).toBeVisible();
});
