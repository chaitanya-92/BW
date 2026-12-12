import { expect, test } from "./authenticated-fixture";

test("landing and horizontal feature track share botanical scrollbar tokens", async ({ page }) => {
  await page.goto("/");
  await expect(async () => {
    await page.locator("#features").scrollIntoViewIfNeeded({ timeout: 1500 });
  }).toPass({ timeout: 10000 });
  const track = page.locator(".ml-native-track");
  await expect(track).toBeVisible();
  await expect(async () => {
    await track.scrollIntoViewIfNeeded({ timeout: 1500 });
  }).toPass({ timeout: 10000 });
  await expect(track).toBeVisible();
  await expect
    .poll(() => track.evaluate((el) => getComputedStyle(el, "::-webkit-scrollbar").height))
    .toBe("4px");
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

test("workspace sidebar has no visible scrollbar and keeps navigation accessible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/dashboard");
  const sidebar = page.locator(".bc-sidebar");
  const nav = sidebar.locator(".bc-sidebar-scroll");
  await expect(nav).toBeVisible();
  await expect(nav).toHaveCSS("scrollbar-width", "none");
  expect(
    await nav.evaluate((element) => getComputedStyle(element, "::-webkit-scrollbar").display),
  ).toBe("none");
  await nav.getByRole("link", { name: "Settings", exact: true }).scrollIntoViewIfNeeded();
});

test("short desktop and mobile navigation remain reachable without a visible scrollbar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 480 });
  await page.goto("/dashboard");
  const nav = page.locator(".bc-sidebar .bc-sidebar-scroll");
  await expect(nav).toHaveCSS("scrollbar-width", "none");
  await nav.getByRole("link", { name: "Settings", exact: true }).focus();
  await expect.poll(() => nav.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 390, height: 480 });
  await page.getByRole("button", { name: "Open navigation sidebar" }).click();
  const mobileNav = page
    .getByRole("dialog", { name: "Mobile navigation" })
    .locator(".bc-sidebar-scroll");
  await expect(mobileNav).toHaveCSS("scrollbar-width", "none");
  await mobileNav.getByRole("link", { name: "Settings", exact: true }).scrollIntoViewIfNeeded();
  await expect.poll(() => mobileNav.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});
