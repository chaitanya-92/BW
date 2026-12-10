import { expect, test } from "@playwright/test";

test("desktop sidebar spans the full height and shares the header baseline", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/dashboard");
  const shell = page.locator(".bc-workspace-chrome");
  await expect(shell).toBeVisible();
  const geometry = await shell.evaluate((element) => {
    const rect = (selector: string) => {
      const r = element.querySelector(selector)!.getBoundingClientRect();
      return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width };
    };
    return {
      sidebar: rect(".bc-sidebar"),
      brand: rect(".bc-sidebar-brand"),
      header: rect(".bc-topbar"),
      content: rect(".bc-workspace"),
      height: window.innerHeight,
    };
  });
  expect(geometry.sidebar.y).toBeCloseTo(0, 0);
  expect(geometry.sidebar.bottom).toBeCloseTo(geometry.height, 0);
  expect(geometry.sidebar.right).toBeCloseTo(geometry.header.x, 0);
  expect(geometry.brand.bottom).toBeCloseTo(geometry.header.bottom, 0);
  expect(geometry.header.x).toBeCloseTo(geometry.content.x, 0);
  expect(geometry.header.bottom).toBeCloseTo(geometry.content.y, 0);
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect
    .poll(async () => {
      const sidebar = await page.locator(".bc-sidebar").boundingBox();
      return Math.round(sidebar?.width ?? 0);
    })
    .toBe(64);
});

test("mobile header and dashboard stay aligned without a desktop sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await expect(page.locator(".bc-sidebar")).not.toBeVisible();
  await expect(page.getByTestId("borrower-dashboard")).toBeVisible();
  const geometry = await page.evaluate(() => {
    const header = document.querySelector(".bc-topbar")!.getBoundingClientRect();
    const main = document.querySelector(".bc-workspace")!.getBoundingClientRect();
    return { headerX: header.x, mainX: main.x, mainRight: main.right, viewport: innerWidth };
  });
  expect(geometry.headerX).toBeCloseTo(0, 0);
  expect(geometry.mainX).toBeCloseTo(0, 0);
  expect(geometry.mainRight).toBeLessThanOrEqual(geometry.viewport + 1);
});
