import { expect, test } from "./authenticated-fixture";

for (const width of [1440, 1024, 768, 390, 320]) {
  test("hero never overlaps at width " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const copy = page.locator(".bc-hero-copy");
    const preview = page.locator(".bc-hero-panel");
    await expect(copy).toBeVisible();
    await expect(preview).toBeVisible();
    const { a, b } = await page.evaluate(() => {
      const copy = document.querySelector(".bc-hero-copy");
      const preview = document.querySelector(".bc-hero-panel");
      if (!copy || !preview) throw new Error("Missing hero elements");
      const rect = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      };
      return { a: rect(copy), b: rect(preview) };
    });
    expect(a.width).toBeGreaterThan(0);
    expect(b.width).toBeGreaterThan(0);
    if (width > 980) {
      expect(a.x + a.width).toBeLessThanOrEqual(b.x + 1);
    } else {
      expect(a.y + a.height).toBeLessThanOrEqual(b.y + 1);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
  });
}

test("workspace navigation and calculator are reachable", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Open workspace" }).click();
  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
  await page
    .getByRole("complementary", { name: "Workspace navigation" })
    .getByRole("link", { name: "Loan calculator", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "Repayment estimate" })).toBeVisible();
});
