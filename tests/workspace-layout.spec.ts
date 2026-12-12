import { expect, test } from "./authenticated-fixture";

test("workspace shell matches the Munnicato split-grid layout", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");
  const header = page.getByRole("banner", { name: "Workspace header" });
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" });
  const main = page.locator("#borrower-workspace");
  await expect(main).toBeVisible();
  await expect(header).toHaveCSS("height", "64px");
  await expect(main).toHaveCSS("border-top-left-radius", "24px");
  await expect(sidebar.getByRole("searchbox")).toHaveCount(0);
  const [h, s, m] = await Promise.all([
    header.boundingBox(),
    sidebar.boundingBox(),
    main.boundingBox(),
  ]);
  if (!h || !s || !m) throw new Error("Workspace geometry unavailable");
  expect(s.y).toBe(h.y);
  expect(s.x + s.width).toBeCloseTo(h.x, 0);
  expect(m.x).toBeCloseTo(h.x, 0);
  expect(m.y).toBeCloseTo(h.y + h.height, 0);
  expect(m.x + m.width).toBeLessThan(1440);
  expect(await sidebar.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    await header.evaluate((el) => getComputedStyle(el).backgroundColor),
  );
  expect(await main.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(
    await sidebar.evaluate((el) => getComputedStyle(el).backgroundColor),
  );
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect.poll(async () => Math.round((await sidebar.boundingBox())?.width ?? 0)).toBe(64);
  await expect.poll(async () => Math.round((await main.boundingBox())?.x ?? 0)).toBe(64);
});

test("mobile retains the rounded workspace without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  const main = page.locator("#borrower-workspace");
  await expect(main).toBeVisible();
  await expect(main).toHaveCSS("border-top-left-radius", "18px");
  const bounds = await main.boundingBox();
  expect(bounds?.x).toBe(8);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
});

test("sidebar navigation keeps shell mounted and loads skeleton in content only", async ({
  page,
}) => {
  let meCalls = 0;
  await page.route("**/api/me", (route) => {
    meCalls++;
    return route.fulfill({
      json: { id: 1, name: "Demo Borrower", email: "demo@example.com", isStaff: false },
    });
  });
  await page.route("**/api/assessments", (route) => route.fulfill({ json: [] }));
  await page.goto("/dashboard");
  await expect(page.getByTestId("borrower-dashboard")).toBeVisible();
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" }),
    header = page.getByRole("banner", { name: "Workspace header" });
  await sidebar.evaluate((el) => el.setAttribute("data-persist-marker", "sidebar"));
  await header.evaluate((el) => el.setAttribute("data-persist-marker", "header"));
  let release: () => void = () => {};
  const wait = new Promise<void>((r) => {
    release = r;
  });
  await page.route("**/api/assessments", async (route) => {
    await wait;
    await route.fulfill({ json: [] });
  });
  try {
    await sidebar.getByRole("link", { name: "Negotiation assistant", exact: true }).click();
    await expect(page).toHaveURL(/negotiation/);
    await expect(
      page.locator("#borrower-workspace").getByTestId("content-skeleton").first(),
    ).toBeVisible();
    await expect(sidebar).toHaveAttribute("data-persist-marker", "sidebar");
    await expect(header).toHaveAttribute("data-persist-marker", "header");
    await expect(page.getByTestId("branded-loader")).toHaveCount(0);
    expect(meCalls).toBe(1);
  } finally {
    release();
  }
  await expect(page.getByRole("heading", { name: "Assessment source" })).toBeVisible();
  await expect(page.locator("#borrower-workspace").getByTestId("content-skeleton")).toHaveCount(0);
  await expect(
    sidebar.getByRole("link", { name: "Negotiation assistant", exact: true }),
  ).toHaveAttribute("aria-current", "page");
});

test("sidebar route changes reset only the content scroll", async ({ page }) => {
  await page.route("**/api/assessments", (route) => route.fulfill({ json: [] }));
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto("/dashboard");
  await expect(page.getByTestId("borrower-dashboard")).toBeVisible();
  const main = page.locator("#borrower-workspace");
  await main.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect.poll(() => main.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page
    .getByRole("complementary", { name: "Workspace navigation" })
    .getByRole("link", { name: "Loan document analyzer", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Loan document analyzer", exact: true }),
  ).toBeVisible();
  await expect.poll(() => main.evaluate((el) => el.scrollTop)).toBe(0);
});
