import { expect, test } from "./authenticated-fixture";
import { readdirSync } from "node:fs";
import { join, parse } from "node:path";

test("motion source filenames resolve unambiguously on case-insensitive filesystems", () => {
  const directory = join(process.cwd(), "components", "motion");
  const names = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.[jt]sx?$/.test(entry.name))
    .map((entry) => parse(entry.name).name.toLowerCase());
  expect(new Set(names).size).toBe(names.length);
});

test("dashboard and questionnaire render without runtime errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/dashboard");
  await expect(page.getByTestId("borrower-dashboard")).toBeVisible();
  await page.getByRole("button", { name: "Open profile" }).click();
  await expect(page.getByRole("menu", { name: "Profile" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/assessment");
  await expect(page.getByRole("heading", { name: "New assessment", exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Loan purpose" })).toBeVisible();
  expect(errors).toEqual([]);
});
