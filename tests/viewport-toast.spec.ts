import { expect, test } from "./authenticated-fixture";

for (const width of [1440, 390]) {
  test("landing chapters fill viewport at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const chapters = page.locator(
      ".bc-landing main > :is(.bc-hero-chapter,.bc-section,.ml-pipeline-section)",
    );
    await expect(chapters).toHaveCount(9);
    for (const chapter of await chapters.all()) {
      await expect(async () => {
        await chapter.scrollIntoViewIfNeeded({ timeout: 1500 });
      }).toPass({ timeout: 10000 });
      await expect
        .poll(async () => (await chapter.boundingBox())?.height ?? 0)
        .toBeGreaterThanOrEqual(899);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    );
  });
}

test("preferences show dismissible toast below the workspace navbar", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Apply preferences" }).click();
  const toast = page.getByTestId("app-toast-container").getByRole("status");
  await expect(toast).toHaveText("Workspace preferences saved.");
  const bar = await page.locator(".bc-topbar").boundingBox();
  await expect
    .poll(async () => (await toast.boundingBox())?.y ?? 0)
    .toBeGreaterThanOrEqual(bar!.y + bar!.height);
  await toast.getByRole("button", { name: "Dismiss notification" }).click();
  await expect(toast).toHaveCount(0);
});

test("failed sign-in shows error toast and preserves form feedback", async ({ page }) => {
  await page.route("**/api/csrf", (route) => route.fulfill({ json: { csrfToken: "test" } }));
  await page.route("**/api/login", (route) =>
    route.fulfill({ status: 401, json: { detail: "Invalid email or password." } }),
  );
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("demo@example.com");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByTestId("app-toast-container").getByRole("alert")).toHaveText(
    "Invalid email or password.",
  );
});
