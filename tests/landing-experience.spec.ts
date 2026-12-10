import { test, expect } from "@playwright/test";

test("floating navbar compacts and follows the selected section", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const header = page.locator(".ml-floating-header");
  await expect(header).not.toHaveClass(/is-compact/);
  await page.getByRole("button", { name: "Features", exact: true }).click();
  await expect(header).toHaveClass(/is-compact/);
  await expect(page.getByRole("button", { name: "Features", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("walkthrough advances and closes with Escape", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "See how it works" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Start your assessment", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Build your borrower profile" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("mobile menu opens and closes after navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile website navigation" })).toBeVisible();
  await page
    .getByRole("navigation", { name: "Mobile website navigation" })
    .getByRole("button", { name: "FAQs" })
    .click();
  await expect(
    page.getByRole("navigation", { name: "Mobile website navigation" }),
  ).not.toBeVisible();
});

test("parallax concepts and EMI slider respond", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "FOIR", exact: true }).click();
  await expect(page.getByRole("button", { name: "FOIR", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const slider = page.getByRole("slider", { name: "Annual interest rate" });
  await slider.focus();
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("12.5");
});
