import { expect, test } from "./authenticated-fixture";

test("sidebar shows all navigation without a search or category dropdown", async ({ page }) => {
  await page.goto("/dashboard");
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" });
  await expect(sidebar.getByRole("combobox")).toHaveCount(0);
  await expect(sidebar.getByRole("searchbox")).toHaveCount(0);
  await expect(sidebar.getByRole("link", { name: "Loan calculator" })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "Settings" })).toBeVisible();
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

test("workspace header and sidebar are a seamless borderless surface", async ({ page }) => {
  await page.goto("/dashboard");
  const header = page.getByRole("banner", { name: "Workspace header" });
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" });
  await expect(header).toHaveCSS("border-bottom-width", "0px");
  await expect(sidebar).toHaveCSS("border-right-width", "0px");
  expect(await header.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(
    await sidebar.evaluate((element) => getComputedStyle(element).backgroundColor),
  );
  await expect(sidebar.getByRole("searchbox")).toHaveCount(0);
  await expect(sidebar.getByRole("combobox")).toHaveCount(0);
});
