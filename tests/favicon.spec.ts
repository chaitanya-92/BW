import { expect, test } from "@playwright/test";

test("all pages expose the branded botanical favicon", async ({ page, request }) => {
  for (const path of ["/", "/dashboard"]) {
    await page.goto(path);
    const icon = page.locator('head link[rel="icon"]').first();
    await expect(icon).toHaveAttribute("href", /\/icon\.svg/);
    const href = await icon.getAttribute("href");
    const response = await request.get(new URL(href!, page.url()).toString());
    expect(response.ok()).toBe(true);
    expect(await response.text()).toContain("#2D705A");
  }
});
