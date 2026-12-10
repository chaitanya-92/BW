import { test, expect } from "@playwright/test";

test("workflow nodes select corresponding detail and route", async ({ page }) => {
  await page.goto("/");
  const diagram = page.getByRole("group", { name: "Interactive borrowing assessment workflow" });
  await expect(diagram.getByRole("button")).toHaveCount(5);
  const node = diagram.getByRole("button", { name: /Compare & negotiate/ });
  await node.click();
  await expect(node).toHaveAttribute("aria-pressed", "true");
  const detail = page.locator(".ml-pipeline-detail");
  await expect(detail).toContainText("Full benchmark comparison requires the backend.");
  await expect(detail.getByRole("link", { name: "Open screen" })).toHaveAttribute(
    "href",
    "/offers",
  );
});

test("marquee can be paused by the user", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const pause = page.getByRole("button", { name: "Pause capability marquee" });
  await pause.click();
  await expect(page.getByRole("button", { name: "Resume capability marquee" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator(".ml-skill-track")).toHaveCSS("animation-play-state", "paused");
});

test("workflow stacks on narrow screens without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".ml-pipeline-node")).toHaveCount(5);
  await expect(page.locator(".ml-pipeline-links")).not.toBeVisible();
  const overflow = await page
    .locator(".ml-pipeline-canvas")
    .evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  expect(overflow).toBe(false);
});
