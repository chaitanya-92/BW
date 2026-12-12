import { expect, test } from "@playwright/test";

test("auth form supports password visibility and requires sign in", async ({ page }) => {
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
  await expect(page.getByRole("link", { name: "Continue as guest" })).toHaveCount(0);
  await page.route("**/api/me", (route) =>
    route.fulfill({ status: 401, json: { detail: "Authentication required." } }),
  );
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login\?next=/);
  await expect(page.locator("#borrower-workspace")).toHaveCount(0);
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

test("sign up checks matching passwords and preserves valid fields", async ({ page }) => {
  await page.route("**/api/auth/google/config", (route) =>
    route.fulfill({ json: { googleEnabled: false } }),
  );
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Fictional Borrower");
  await page.getByLabel("Email", { exact: true }).fill("demo@example.com");
  await page.getByLabel("Password", { exact: true }).fill("Strong-password-92!");
  await page.getByLabel("Confirm password", { exact: true }).fill("different");
  await page.getByRole("button", { name: "Register", exact: true }).click();
  await expect(page.getByText("Passwords do not match.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Confirm password", { exact: true })).toBeFocused();
  await expect(page.getByLabel("Full name")).toHaveValue("Fictional Borrower");
  await page.getByLabel("Confirm password", { exact: true }).fill("Strong-password-92!");
  await expect(page.getByText("Passwords match", { exact: true })).toBeVisible();
});
for (const size of [
  { width: 1440, height: 800 },
  { width: 390, height: 844 },
]) {
  test("authentication layout has no horizontal overflow at " + size.width, async ({ page }) => {
    await page.setViewportSize(size);
    for (const path of ["/login", "/register"]) {
      await page.goto(path);
      await expect(page.getByTestId("auth-page")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        path === "/login" ? "Welcome back" : "Create your account",
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      ).toBe(true);
    }
  });
}

test("login and signup switch in place, preserve email and return URL", async ({ page }) => {
  let configRequests = 0;
  await page.route("**/api/me", (route) =>
    route.fulfill({ status: 401, json: { detail: "Authentication required." } }),
  );
  await page.route("**/api/auth/google/config", (route) => {
    configRequests++;
    return route.fulfill({ json: { googleEnabled: false } });
  });
  await page.goto("/login?next=%2Fmulti-offers");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back");
  await page.getByLabel("Email", { exact: true }).fill("demo@example.com");
  await page.getByLabel("Password", { exact: true }).fill("temporary-password");
  await page
    .locator(".bc-auth-story")
    .evaluate((el) => el.setAttribute("data-stability-marker", "original"));
  await page
    .getByRole("navigation", { name: "Account access" })
    .getByRole("link", { name: "Sign up" })
    .click();
  await expect(page).toHaveURL(/register\?next=%2Fmulti-offers/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Create your account");
  await expect(page.locator(".bc-auth-story")).toHaveAttribute("data-stability-marker", "original");
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue("demo@example.com");
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back");
  await expect(page.locator(".bc-auth-story")).toHaveAttribute("data-stability-marker", "original");
  expect(configRequests).toBe(1);
});

test("session verification uses branded loader without exposing workspace", async ({ page }) => {
  let release: () => void = () => {};
  const wait = new Promise<void>((r) => {
    release = r;
  });
  await page.route("**/api/me", async (route) => {
    await wait;
    await route.fulfill({ status: 401, json: { detail: "Authentication required." } });
  });
  try {
    await page.goto("/dashboard");
    await expect(page.getByTestId("branded-loader")).toBeVisible();
    await expect(page.locator("#borrower-workspace")).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page).toHaveURL(/login/);
});
