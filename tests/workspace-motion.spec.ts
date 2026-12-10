import { expect, test } from "@playwright/test";

test("workspace navigation filters with the shared Munnicato dropdown", async ({ page }) => {
  await page.goto("/dashboard");
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" });
  await sidebar.getByRole("combobox", { name: "Navigation category" }).click();
  await page.getByRole("option", { name: "Account", exact: true }).click();
  await expect(sidebar.getByRole("link", { name: "Settings" })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "Loan calculator" })).toHaveCount(0);
  await sidebar.getByRole("combobox", { name: "Navigation category" }).click();
  await page.getByRole("option", { name: "All sections", exact: true }).click();
  await sidebar.getByRole("searchbox", { name: "Search navigation" }).fill("calculator");
  await expect(sidebar.getByRole("link", { name: "Loan calculator" })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "Results" })).toHaveCount(0);
});

test("profile menu closes with Escape and can switch navigation mode", async ({ page }) => {
  await page.goto("/dashboard");
  const trigger = page.getByRole("button", { name: "Open profile" });
  await trigger.click();
  await expect(page.getByRole("menu", { name: "Profile" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu", { name: "Profile" })).toHaveCount(0);
  await trigger.click();
  await page.getByRole("menuitem", { name: "Switch to dock navigation" }).click();
  await expect(page.getByTestId("workspace-dock")).toBeVisible();
  await page
    .getByRole("navigation", { name: "Dock navigation" })
    .getByRole("button", { name: "Loan calculator" })
    .click();
  await expect(page.getByRole("heading", { name: "Loan calculator" })).toBeVisible();
});

test("mobile navigation opens and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Open navigation sidebar" }).click();
  await expect(page.getByRole("dialog", { name: "Mobile navigation" })).toBeVisible();
  await page.getByRole("button", { name: "Close sidebar" }).click();
  await expect(page.getByRole("dialog", { name: "Mobile navigation" })).not.toBeVisible();
});
