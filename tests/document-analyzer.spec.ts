import { expect, test } from "./authenticated-fixture";

test("document analyzer detects fictional text locally", async ({ page }) => {
  await page.goto("/documents");
  await page.getByRole("button", { name: "Load fictional example" }).click();
  const findings = page.getByTestId("document-findings");
  await expect(findings).toContainText("300,000");
  await expect(findings).toContainText("12.75");
  await expect(findings).toContainText("36 months");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(findings).toHaveCount(0);
});

function samplePdf() {
  const stream = "BT /F1 12 Tf 50 700 Td (Loan amount: INR 300,000) Tj ET";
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
