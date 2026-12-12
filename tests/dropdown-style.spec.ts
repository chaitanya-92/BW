import { expect, test } from "./authenticated-fixture";

test("assessment dropdown keeps all option labels above the animated hover surface", async ({
  page,
}) => {
  await page.goto("/assessment");
  const trigger = page.getByRole("combobox", { name: "Loan purpose" });
  await trigger.click();
  const list = page.getByRole("listbox", { name: "Loan purpose" });
  await expect(list).toBeVisible();
  await expect(list.getByRole("option")).toHaveCount(6);
  const row = list.getByRole("option", { name: "Education", exact: true });
  await row.hover();
  await expect(row).toHaveAttribute("data-motion-hover", "true");
  await expect(row).toHaveCSS("z-index", "1");
  await expect(row.locator(".muni-option-content")).toHaveCSS("z-index", "2");
  await expect(list.locator(".muni-dropdown-moving-hover")).toHaveCSS("z-index", "0");
  await expect(row).toHaveText("Education");
  await row.click();
  await expect(trigger).toHaveText("Education");
  await trigger.click();
  await expect(row).toHaveAttribute("aria-selected", "true");
  await expect(row.locator(".motion-pill-active")).toHaveCSS("z-index", "0");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveText("Medical");
  await expect(list).toHaveCount(0);
});

test("profile menu uses the same safe hover layering", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Open profile" }).click();
  const menu = page.getByRole("menu", { name: "Profile" });
  const item = menu.getByRole("menuitem", { name: "Settings", exact: true });
  await item.hover();
  await expect(item).toHaveCSS("z-index", "1");
  await expect(menu.locator(".muni-dropdown-moving-hover")).toHaveCSS("z-index", "0");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
});

test("assessment fields have aligned dropdown triggers", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/assessment");
  const purpose = page.getByRole("combobox", { name: "Loan purpose" });
  const product = page.getByRole("combobox", { name: "Loan product" });
  await expect(purpose).toHaveCSS("height", "40px");
  await expect(product).toHaveCSS("height", "40px");
  const a = await purpose.boundingBox();
  const b = await product.boundingBox();
  expect(a?.y).toBe(b?.y);
});

test("loan products depend on purpose and stale choices clear", async ({ page }) => {
  await page.goto("/assessment");
  const purpose = page.getByRole("combobox", { name: "Loan purpose" }),
    product = page.getByRole("combobox", { name: "Loan product" });
  await expect(product).toBeDisabled();
  await purpose.click();
  await page.getByRole("option", { name: "Business", exact: true }).click();
  await product.click();
  await expect(page.getByRole("option", { name: "Personal loan", exact: true })).toHaveCount(0);
  await page.getByRole("option", { name: "Business loan", exact: true }).click();
  await purpose.click();
  await page.getByRole("option", { name: "Education", exact: true }).click();
  await expect(product).toHaveText("Select");
  await product.click();
  await expect(page.getByRole("option", { name: "Business loan", exact: true })).toHaveCount(0);
  await expect(page.getByRole("option", { name: "Personal loan", exact: true })).toBeVisible();
});

test("persona actions align despite different descriptions", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.route("**/api/personas", (route) =>
    route.fulfill({
      json: [1, 2, 3, 4].map((id) => ({
        id,
        name: "Demo " + id,
        description:
          id % 2
            ? "Stable income."
            : "A longer fictional borrower description with several words and more detail.",
        answers: { employment: "Salaried", income: 55000, emi: 6000, amount: 300000, tenure: 36 },
      })),
    }),
  );
  await page.goto("/personas");
  const buttons = page.getByRole("button", { name: "Load persona" });
  await expect(buttons).toHaveCount(4);
  const bounds = await buttons.evaluateAll((els) =>
    els.map((e) => ({ y: e.getBoundingClientRect().y, height: e.getBoundingClientRect().height })),
  );
  expect(Math.max(...bounds.map((b) => b.y)) - Math.min(...bounds.map((b) => b.y))).toBeLessThan(2);
});
