"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { FileText, ShieldCheck, UploadCloud, LoaderCircle } from "lucide-react";
import { notify } from "../ui/toast";

const patterns = [
  [
    "Loan principal",
    /(?:loan amount|sanctioned amount|principal amount)\s*[:=]?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)/i,
  ],
  [
    "Annual interest rate",
    /(?:annual interest rate|interest rate|rate of interest)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%/i,
  ],
  ["APR", /(?:annual percentage rate|\bAPR\b)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%/i],
  ["Tenure", /(?:loan tenure|repayment period|tenure)\s*[:=]?\s*(\d+)\s*(months?|years?)/i],
  [
    "Processing fee",
    /(?:processing fee|processing charge)\s*[:=]?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)(\s*%)?/i,
  ],
  [
    "EMI",
    /(?:monthly EMI|\bEMI\b|monthly instalment|monthly installment)\s*[:=]?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)/i,
  ],
];
const sample =
  "Loan amount: INR 300,000\nAnnual interest rate: 12%\nAPR: 12.75%\nTenure: 36 months\nProcessing fee: INR 3,000\nMonthly EMI: INR 9,964\nPrepayment charges: refer to agreement.";
function analyze(text) {
  const flattened = text.replace(/\s+/g, " ").trim();
  return patterns.map(([label, regex]) => {
    const m = regex.exec(flattened);
    return {
      label,
      value: m ? m.slice(1).filter(Boolean).join(" ") : "",
      excerpt: m ? flattened.slice(Math.max(0, m.index - 12), m.index + m[0].length + 25) : "",
    };
  });
}
export default function DocumentAnalyzer() {
  const [text, setText] = useState(""),
    [rows, setRows] = useState([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [fileName, setFileName] = useState("");
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const reading = useRef(false);
  function dropped(event) {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (reading.current) return;
    const files = event.dataTransfer.files;
    if (files.length !== 1) {
      setError("Drop one PDF at a time.");
      notify("Drop one PDF at a time.", "error");
      return;
    }
    read(files[0]);
  }
  async function read(file) {
    if (!file || reading.current) return;
    setError("");
    setRows([]);
    setText("");
    setFileName("");
    if (file.size > 5 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Select a PDF of 5 MB or less.");
      notify("Select a PDF of 5 MB or less.", "error");
      return;
    }
    reading.current = true;
    setBusy(true);
    let task;
    let timeout;
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      task = pdfjs.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
        isEvalSupported: false,
        disableFontFace: true,
        useSystemFonts: false,
        stopAtErrors: true,
      });
      const extraction = async () => {
        const pdf = await task.promise;
        if (pdf.numPages > 12) throw Error("Use a document with no more than 12 pages.");
        let parts = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          parts.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
          page.cleanup();
        }
        return parts.join("\n");
      };
      const extracted = await Promise.race([
        extraction(),
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(Error("PDF reading timed out.")), 20000);
        }),
      ]);
      if (!extracted.trim())
        throw Error(
          "No readable text found. Scanned PDFs require OCR; paste text manually instead.",
        );
      const bounded = extracted.slice(0, 100000);
      setText(bounded);
      setRows(analyze(bounded));
      setFileName(file.name);
      notify("Document text extracted. Verify every detected value.", "info");
    } catch (e) {
      setError(e.message || "Unable to read the PDF.");
      notify(e.message || "Unable to read the PDF.", "error");
    } finally {
      clearTimeout(timeout);
      if (task)
        try {
          await task.destroy();
        } catch {}
      reading.current = false;
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  function clear() {
    setText("");
    setRows([]);
    setError("");
    setFileName("");
    if (input.current) input.current.value = "";
  }
  return (
    <div className="bi-stack">
      <section className="bc-panel bi-panel">
        <div className="flex gap-3 items-center">
          <ShieldCheck size={21} className="text-primary" />
          <div>
            <h2>Private document review</h2>
            <p className="text-xs bc-muted">
              PDF text is extracted in your browser. No file or extracted text is sent to the
              backend or stored by this tool.
            </p>
          </div>
        </div>
        <div
          className={"bc-drop-zone" + (dragging ? " is-dragging" : "")}
          aria-busy={busy}
          onDragEnter={(e) => {
            e.preventDefault();
            dragDepth.current++;
            if (!reading.current) setDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = reading.current ? "none" : "copy";
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            dragDepth.current = Math.max(0, dragDepth.current - 1);
            if (!dragDepth.current) setDragging(false);
          }}
          onDrop={dropped}
        >
          {busy ? (
            <LoaderCircle size={28} className="bc-auth-spinner" />
          ) : (
            <UploadCloud size={30} aria-hidden="true" />
          )}
          <strong>
            {busy
              ? "Extracting document…"
              : dragging
                ? "Drop your PDF here"
                : "Drag and drop a loan offer PDF"}
          </strong>
          <span className="text-xs bc-muted">PDF · up to 5 MB · 12 pages</span>
          <label className="btn btn-outline btn-sm bc-file-button">
            {busy ? "Reading PDF…" : "Browse files"}
            <input
              ref={input}
              type="file"
              aria-label="Select loan offer PDF (max 5 MB, 12 pages)"
              accept=".pdf,application/pdf"
              disabled={busy}
              onChange={(e) => read(e.target.files?.[0])}
            />
          </label>
        </div>
        {fileName && <p className="text-xs">{fileName}</p>}
        <label className="bc-field">
          Or paste offer text
          <textarea
            className="textarea w-full min-h-40"
            maxLength={100000}
            disabled={busy}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setRows([]);
            }}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn btn-primary btn-sm"
            disabled={busy || !text.trim()}
            onClick={() => {
              setRows(analyze(text));
              notify("Review detected terms before using them.", "info");
            }}
          >
            {busy ? "Reading PDF…" : "Analyze text"}
          </button>
          <button
            className="btn btn-outline btn-sm"
            disabled={busy}
            onClick={() => {
              setText(sample);
              setRows(analyze(sample));
              setFileName("");
              setError("");
            }}
          >
            Load fictional example
          </button>
          <button className="btn btn-ghost btn-sm" disabled={busy} onClick={clear}>
            Clear
          </button>
        </div>
        {error && (
          <p role="alert" className="bc-notice">
            {error}
          </p>
        )}
      </section>
      {!!rows.length && (
        <section className="bc-panel bi-panel" data-testid="document-findings">
          <div className="flex gap-2 items-center">
            <FileText size={20} className="text-primary" />
            <h2>Detected terms — verify against the original</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Field</th>
                  <th>Detected text</th>
                  <th>Source excerpt</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td>
                      <strong>{row.value || "Not detected"}</strong>
                    </td>
                    <td className="text-xs">{row.excerpt || "Review manually."}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs bc-muted">
            Pattern-based extraction is not legal advice or a complete document interpretation. It
            may misread tables or select the wrong occurrence; check fixed/floating rate, fees,
            penalties and collateral conditions manually. Image-only scans are not supported.
          </p>
          <Link href="/multi-offers" className="btn btn-primary btn-sm w-fit">
            Enter verified terms in compare lenders
          </Link>
        </section>
      )}
    </div>
  );
}
