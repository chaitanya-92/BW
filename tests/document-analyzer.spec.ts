import { expect, test } from "./authenticated-fixture";

test.beforeEach(async ({ page }) => {
  let seq = 0;
  let rows: any[] = [];
  await page.route("**/api/csrf", (route) => route.fulfill({ json: { csrfToken: "test" } }));
  await page.route("**/api/comparisons", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/documents", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: rows });
    const body = route.request().postDataBuffer()?.toString("utf8") || "";
    const review = body.match(/name="review"\r\n\r\n([^\r\n]+)/);
    const name = body.match(/filename="([^"]+)"/);
    if (!review || !name)
      return route.fulfill({ status: 400, json: { detail: "Invalid test upload" } });
    if (!name[1].endsWith(".pdf"))
      return route.fulfill({ status: 400, json: { detail: "Select a PDF of 5 MB or less." } });
    const row = { id: ++seq, name: name[1], ...JSON.parse(review[1]) };
    rows.push(row);
    return route.fulfill({ status: 201, json: row });
  });
  await page.route("**/api/documents/clear", (route) => {
    rows = [];
    return route.fulfill({ status: 204 });
  });
  await page.route(/\/api\/documents\/\d+$/, (route) => {
    const id = Number(route.request().url().split("/").pop());
    if (route.request().method() === "DELETE") {
      rows = rows.filter((d) => d.id !== id);
      return route.fulfill({ status: 204 });
    }
    const row = rows.find((d) => d.id === id);
    Object.assign(row, route.request().postDataJSON());
    return route.fulfill({ json: row });
  });
});

test("document analyzer detects fictional text locally", async ({ page }) => {
  await page.goto("/documents");
  await page.getByRole("button", { name: "Load fictional example" }).click();
  const findings = page.getByTestId("document-findings");
  await expect(findings).toContainText("300,000");
  await expect(findings).toContainText("12.75");
  await expect(findings).toContainText("36 months");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Clear document review?" })
    .getByRole("button", { name: "Clear all", exact: true })
    .click();
  await expect(findings).toHaveCount(0);
});

function samplePdf(rate = 12, fee = 0) {
  const stream =
    "BT /F1 12 Tf 50 700 Td (Loan amount: INR 300,000) Tj 0 -20 Td (Annual interest rate: " +
    rate +
    "%) Tj 0 -20 Td (Loan tenure: 36 months) Tj 0 -20 Td (Processing fee: INR " +
    fee +
    ") Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + Buffer.byteLength(stream) + " >>\nstream\n" + stream + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  });
  const xref = Buffer.byteLength(pdf);
  pdf +=
    "xref\n0 6\n0000000000 65535 f \n" +
    offsets
      .slice(1)
      .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
      .join("") +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
    xref +
    "\n%%EOF\n";
  return Buffer.from(pdf);
}

test("extracts text from a real one-page PDF without uploading it", async ({ page }) => {
  await page.goto("/documents");
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "fictional.pdf", mimeType: "application/pdf", buffer: samplePdf() });
  await expect(page.getByTestId("document-findings")).toContainText("300,000", { timeout: 20000 });
});

test("drag and drop validates non-PDF files", async ({ page }) => {
  await page.goto("/documents");
  const zone = page.locator(".bc-drop-zone");
  await expect(zone).toBeVisible();
  await zone.evaluate((el) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(["not pdf"], "offer.txt", { type: "text/plain" }));
    el.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer }));
  });
  await expect(
    page.getByText("Select a PDF of 5 MB or less.", { exact: true }).first(),
  ).toBeVisible();
});

test("accepts multiple PDFs and keeps each result separate", async ({ page }) => {
  await page.goto("/documents");
  await page.locator('input[type="file"]').setInputFiles([
    { name: "A.pdf", mimeType: "application/pdf", buffer: samplePdf() },
    { name: "B.pdf", mimeType: "application/pdf", buffer: samplePdf() },
  ]);
  await expect(page.getByText("Ready for review", { exact: true })).toHaveCount(2, {
    timeout: 30000,
  });
  await page.getByRole("button", { name: /B.pdf Ready for review/ }).click();
  await expect(page.getByTestId("document-findings")).toContainText("B.pdf");
});

test("five loan PDFs parse and transfer verified terms", async ({ page }) => {
  test.setTimeout(90000);
  await page.route("**/api/assessments", (route) => route.fulfill({ json: [] }));
  await page.goto("/documents");
  await page.locator('input[type="file"]').setInputFiles(
    Array.from({ length: 5 }, (_, i) => ({
      name: "Lender " + (i + 1) + ".pdf",
      mimeType: "application/pdf",
      buffer: samplePdf(11 + i, 100 * i),
    })),
  );
  await expect(page.getByText("Ready for review", { exact: true })).toHaveCount(5, {
    timeout: 60000,
  });
  for (let i = 1; i <= 5; i++) {
    await page
      .getByRole("button", { name: new RegExp("Lender " + i + "\\.pdf Ready for review") })
      .click();
    await expect(page.getByLabel("Principal (₹)", { exact: true })).toHaveValue("300000");
    await expect(page.getByLabel("Annual fixed interest (%)", { exact: true })).toHaveValue(
      String(10 + i),
    );
    // Bulk confirmation replaces individual verification.
  }
  await page.getByRole("button", { name: "Review & transfer all 5 offers" }).click();
  await page
    .getByRole("dialog", { name: "Review and transfer all offers?" })
    .getByRole("button", { name: "Confirm & compare offers", exact: true })
    .click();
  await expect(page).toHaveURL(/multi-offers/);
  await expect(page.getByRole("button", { name: "Compare lenders", exact: true })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Load 5 demo offers" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Load demo profile" })).toHaveCount(0);
  await expect(page.getByLabel("Lender name", { exact: true })).toHaveCount(5);
  await expect(page.getByLabel("Annual rate (%)", { exact: true }).first()).toHaveValue("11");
});

test("document removal and clear require confirmation and cancellation preserves data", async ({
  page,
}) => {
  await page.goto("/documents");
  await page.getByRole("button", { name: "Load fictional example" }).click();
  await page.getByRole("button", { name: "Load fictional example" }).click();
  const docs = page.locator(".bc-doc-item");
  await expect(docs).toHaveCount(2);
  await page.getByRole("button", { name: "Remove Fictional example", exact: true }).first().click();
  const remove = page.getByRole("dialog", { name: "Remove document?" });
  await expect(remove).toBeVisible();
  await expect(remove.getByRole("button", { name: "Cancel" })).toBeFocused();
  await remove.getByRole("button", { name: "Cancel" }).click();
  await expect(docs).toHaveCount(2);
  await page.getByRole("button", { name: "Remove Fictional example", exact: true }).first().click();
  await remove.getByRole("button", { name: "Remove document", exact: true }).click();
  await expect(docs).toHaveCount(1);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  const clear = page.getByRole("dialog", { name: "Clear document review?" });
  await expect(clear).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(clear).not.toBeVisible();
  await expect(docs).toHaveCount(1);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await clear.getByRole("button", { name: "Clear all", exact: true }).click();
  await expect(docs).toHaveCount(0);
});

test("uploaded PDFs return after page reload", async ({ page }) => {
  await page.goto("/documents");
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "persistent.pdf", mimeType: "application/pdf", buffer: samplePdf() });
  await expect(page.getByRole("link", { name: "Download PDF" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: /persistent.pdf Ready for review/ })).toBeVisible();
});
