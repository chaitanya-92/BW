import { expect, test } from "@playwright/test";

test("landing and horizontal feature track share botanical scrollbar tokens", async ({ page }) => {
  await page.goto("/");
  const track = page.locator(".ml-native-track");
  await expect(track).toBeVisible();
  const values = await track.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      size: style.getPropertyValue("--bc-scroll-size").trim(),
      thumb: style.getPropertyValue("--bc-scroll-thumb").trim(),
      pageThumb: getComputedStyle(document.documentElement)
        .getPropertyValue("--bc-scroll-thumb")
        .trim(),
      overflowX: style.overflowX,
      scrollable: element.scrollWidth > element.clientWidth,
    };
  });
  expect(values.size).toBe("4px");
  expect(values.thumb).not.toBe("");
  expect(values.thumb).toBe(values.pageThumb);
  expect(values.overflowX).toMatch(/auto|scroll/);
  expect(values.scrollable).toBe(true);
  await track.evaluate((element) => {
    element.scrollLeft = 100;
  });
  await expect.poll(() => track.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
});

test("workspace sidebar uses the slim theme scrollbar", async ({ page }) => {
  await page.goto("/dashboard");
  const sidebar = page.locator(".bc-sidebar");
  await expect(sidebar).toBeVisible();
  expect(
    await sidebar.evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--bc-scroll-size").trim(),
    ),
  ).toBe("2px");
});
