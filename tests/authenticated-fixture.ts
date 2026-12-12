import { test as base, expect } from "@playwright/test";
export { expect };
export const test = base.extend<{ mockSession: void }>({
  mockSession: [
    async ({ page }, use) => {
      await page.route("**/api/me", (route) => {
        const pathname = new URL(route.request().frame().url()).pathname;
        return route.fulfill(
          pathname === "/login" || pathname === "/register"
            ? { status: 401, json: { detail: "Authentication required." } }
            : { json: { id: 1, name: "Demo Borrower", email: "demo@example.com", isStaff: false } },
        );
      });
      await use();
    },
    { auto: true },
  ],
});
