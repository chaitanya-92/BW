import { expect, test } from "@playwright/test";

test("auth form supports password visibility and guest entry", async ({ page }) => {
  await page.route("**/api/auth/google/config", (route) =>
    route.fulfill({ json: { googleEnabled: false } }),
  );
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeDisabled();
  await page.getByLabel("Password", { exact: true }).fill("example-password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "password");
  await page.getByRole("link", { name: "Continue as guest" }).click();
  await expect(page).toHaveURL(/dashboard/);
});
test("Google option enabled by backend configuration", async ({ page }) => {
  await page.route("**/api/auth/google/config", (route) =>
    route.fulfill({ json: { googleEnabled: true } }),
  );
  await page.route("**/api/csrf", (route) => route.fulfill({ json: { csrfToken: "test" } }));
  await page.route("**/api/auth/google/start", (route) =>
    route.fulfill({ status: 503, json: { detail: "Google unavailable." } }),
  );
  await page.goto("/register");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page.getByTestId("app-toast-container").getByRole("alert")).toHaveText(
    "Google unavailable.",
  );
});
