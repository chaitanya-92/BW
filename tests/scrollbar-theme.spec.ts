import { expect, test } from "@playwright/test";

test("landing and horizontal feature track share botanical scrollbar tokens", async ({ page }) => {
  await page.goto("/");
  const track = page.locator(".ml-native-track");
  await expect(track).toBeVisible();
  const values = await track.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      size: getComputedStyle(element, "::-webkit-scrollbar").height,
      thumb: getComputedStyle(element, "::-webkit-scrollbar-thumb").backgroundColor,
      pageThumb: getComputedStyle(document.documentElement, "::-webkit-scrollbar-thumb")
        .backgroundColor,
      overflowX: style.overflowX,
      scrollable: element.scrollWidth > element.clientWidth,
    };
  });
  expect(values.size).toBe("4px");
  expect(values.thumb).not.toBe("");
  expect(values.thumb).not.toBe("rgba(0, 0, 0, 0)");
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
