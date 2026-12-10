import { expect, test } from "@playwright/test";

test.skip(
  process.env.BC_INTEGRATION !== "1" || !process.env.BC_DEMO_STAFF_PASSWORD,
  "Requires isolated CI staff account",
);
test("staff can access protected rules, questions and demo management", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("staff-demo@example.com");
  await page.getByLabel("Password", { exact: true }).fill(process.env.BC_DEMO_STAFF_PASSWORD!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.getByRole("button", { name: "Open profile" }).click();
  await page.getByRole("menuitem", { name: "Administration workspace" }).click();
  await expect(page).toHaveURL(/admin/);
  await expect(page.getByRole("link", { name: "Rule sets", exact: true })).toBeVisible();
  await page.goto("/admin/rules");
  await expect(page.getByRole("heading", { name: /Financial rule version/ })).toBeVisible();
  if (process.env.BC_CAPTURE === "1")
    await page.screenshot({ path: "release-evidence/14-admin-rules.png", animations: "disabled" });
  await page.goto("/admin/questions");
  await expect(page.getByRole("button", { name: "Save question" }).first()).toBeVisible();
  if (process.env.BC_CAPTURE === "1")
    await page.screenshot({
      path: "release-evidence/15-admin-questions.png",
      animations: "disabled",
    });
  await page.goto("/admin/personas");
  await expect(page.getByRole("button", { name: "Create profile" })).toBeEnabled();
  if (process.env.BC_CAPTURE === "1")
    await page.screenshot({
      path: "release-evidence/16-admin-personas.png",
      animations: "disabled",
    });
});
