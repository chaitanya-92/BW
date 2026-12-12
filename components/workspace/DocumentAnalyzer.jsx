"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  ShieldCheck,
  UploadCloud,
  LoaderCircle,
  Trash2,
  CheckCircle2,
  CircleAlert,
} from "lucide-react";
import { notify } from "../ui/toast";
import { ConfirmDialog } from "../ui/Feedback";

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
function numeric(value) {
  return value ? Number(value.replaceAll(",", "")) : NaN;
}
function reviewTerms(rows, name) {
  const value = (label) => rows.find((r) => r.label === label)?.value || "";
  const term = value("Tenure").match(/^(\d+)\s*(months?|years?)$/i);
  const principal = numeric(value("Loan principal")),
    feeText = value("Processing fee");
  const fee = feeText.endsWith("%")
    ? (principal * numeric(feeText.replace("%", "").trim())) / 100
    : numeric(feeText);
  return {
    name: name
      .replace(/\.pdf$/i, "")
      .replace(/[_-]+/g, " ")
      .slice(0, 80),
    amount: Number.isFinite(principal) ? String(principal) : "",
    tenure: term ? String(Number(term[1]) * (term[2].startsWith("year") ? 12 : 1)) : "",
    rate: value("Annual interest rate"),
    fee: Number.isFinite(fee) ? String(Math.round(fee * 100) / 100) : "",
  };
}
let readerPromise;
function loadPdfReader() {
  if (!readerPromise) {
    // A same-origin native ESM import, not a Next.js/webpack package import.
    readerPromise = import(
      /* webpackIgnore: true */ /* turbopackIgnore: true */ "/pdf-engine/pdf.min.mjs"
    )
      .then((pdfjs) => {
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf-engine/pdf.worker.min.mjs";
        return pdfjs;
      })
      .catch((error) => {
        readerPromise = undefined;
        console.error("PDF reader initialization failed", error);
        throw Error(
          "PDF reader could not start. Restart the development server and refresh the page.",
        );
      });
  }
  return readerPromise;
}
async function extract(file) {
  if (!file.name.toLowerCase().endsWith(".pdf") || file.size > 5 * 1024 * 1024)
    throw Error("Select a PDF of 5 MB or less.");
  let task, timer;
  try {
    const pdfjs = await loadPdfReader();
    task = pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      isEvalSupported: false,
      disableFontFace: true,
      useSystemFonts: false,
      stopAtErrors: true,
      cMapUrl: "/pdf-engine/cmaps/",
      cMapPacked: true,
      standardFontDataUrl: "/pdf-engine/standard_fonts/",
      wasmUrl: "/pdf-engine/wasm/",
    });
    const work = async () => {
      const pdf = await task.promise;
      if (pdf.numPages > 12) throw Error("Use a document with no more than 12 pages.");
      const parts = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i),
          content = await page.getTextContent();
        parts.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
        page.cleanup();
      }
      return parts.join("\n").slice(0, 100000);
    };
    const text = await Promise.race([
      work(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error("PDF reading timed out.")), 20000);
      }),
    ]);
    if (!text.trim())
      throw Error("No readable text found. Scanned PDFs require OCR; paste text manually.");
    return text;
  } finally {
    clearTimeout(timer);
    if (task)
      try {
        await task.destroy();
      } catch {}
  }
}
function validTerms(t) {
  return (
    !!t?.name.trim() &&
    ["amount", "tenure", "rate", "fee"].every(
      (k) => t[k] !== "" && Number.isFinite(Number(t[k])),
    ) &&
    Number(t.amount) > 0 &&
    Number(t.amount) <= 1e9 &&
    Number.isInteger(Number(t.tenure)) &&
    Number(t.tenure) >= 1 &&
    Number(t.tenure) <= 600 &&
    Number(t.rate) >= 0 &&
    Number(t.rate) <= 100 &&
    Number(t.fee) >= 0 &&
    Number(t.fee) < Number(t.amount)
  );
}
export default function DocumentAnalyzer() {
  const router = useRouter();
  const [docs, setDocs] = useState([]),
    [selected, setSelected] = useState(null),
    [paste, setPaste] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [dragging, setDragging] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const input = useRef(null),
    reading = useRef(false),
    dragDepth = useRef(0),
    sequence = useRef(0);
  const current = docs.find((d) => d.id === selected);
  const ready = docs.filter((d) => d.status === "ready"),
    verified = ready.filter((d) => d.verified && validTerms(d.terms));
  const candidates = ready.filter((d) => validTerms(d.terms));
  const allReady = docs.length > 0 && candidates.length === docs.length;
  const equivalent = candidates.every(
    (d) =>
      Number(d.terms.amount) === Number(candidates[0]?.terms.amount) &&
      Number(d.terms.tenure) === Number(candidates[0]?.terms.tenure),
  );
  function patch(id, changes) {
    setDocs((old) => old.map((d) => (d.id === id ? { ...d, ...changes } : d)));
  }
  async function addFiles(files) {
    if (reading.current || !files.length) return;
    setError("");
    if (files.length + docs.length > 5) {
      setError("Add up to five PDFs per comparison. Remove a document first.");
      notify("Maximum five documents per comparison.", "error");
      return;
    }
    reading.current = true;
    setBusy(true);
    const batch = Array.from(files).map((file) => ({
      id: ++sequence.current,
      name: file.name,
      status: "queued",
      file,
    }));
    setDocs((old) => [...old, ...batch.map(({ file, ...d }) => d)]);
    setSelected(batch[0].id);
    let success = 0;
    try {
      for (const d of batch) {
        patch(d.id, { status: "reading" });
        try {
          const text = await extract(d.file),
            rows = analyze(text);
          patch(d.id, {
            status: "ready",
            text,
            rows,
            terms: reviewTerms(rows, d.name),
            verified: false,
          });
          success++;
        } catch (e) {
          console.error("PDF extraction failed", e);
          patch(d.id, { status: "error", error: e.message || "Unable to read PDF." });
        }
      }
      if (success)
        notify(success + " of " + batch.length + " documents extracted. Review the terms.", "info");
      if (success !== batch.length) {
        setError("Some documents could not be read. Check their individual errors.");
        notify("Some documents could not be read.", "error");
      }
    } finally {
      reading.current = false;
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  function addText(text, name) {
    if (!text.trim() || busy) return;
    if (docs.length >= 5) {
      notify("Remove a document first.", "error");
      return;
    }
    const id = ++sequence.current,
      rows = analyze(text);
    setDocs((old) => [
      ...old,
      { id, name, status: "ready", text, rows, terms: reviewTerms(rows, name), verified: false },
    ]);
    setSelected(id);
    setError("");
    setPaste("");
  }
  function remove(id) {
    setDocs((old) => old.filter((d) => d.id !== id));
    if (selected === id) setSelected(docs.find((d) => d.id !== id)?.id ?? null);
    setError("");
    notify("Document removed.");
  }
  function clear() {
    setDocs([]);
    setSelected(null);
    setPaste("");
    setError("");
    if (input.current) input.current.value = "";
    notify("Document review cleared.");
  }
  function transfer() {
    if (busy || !allReady || !equivalent) return;
    try {
      sessionStorage.setItem(
        "bc-verified-offers",
        JSON.stringify({
          amount: candidates[0].terms.amount,
          tenure: candidates[0].terms.tenure,
          offers: candidates.map((d) => ({
            name: d.terms.name,
            rate: d.terms.rate,
            fee: d.terms.fee,
          })),
        }),
      );
      notify(candidates.length + " reviewed offers transferred.");
      router.push("/multi-offers");
    } catch {
      notify("Unable to transfer terms. Enter them manually.", "error");
    }
  }
  return (
    <div className="bi-stack">
      <section className="bc-panel bi-panel">
        <div className="flex gap-3 items-center">
          <ShieldCheck size={21} className="text-primary" />
          <div>
            <h2>Private document review</h2>
            <p className="text-xs bc-muted">
              PDFs and extracted text stay in your browser. Only verified comparison terms are
              transferred when you choose.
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
          onDrop={(e) => {
            e.preventDefault();
            dragDepth.current = 0;
            setDragging(false);
            addFiles(Array.from(e.dataTransfer.files));
          }}
        >
          {busy ? (
            <LoaderCircle size={28} className="bc-auth-spinner" />
          ) : (
            <UploadCloud size={30} aria-hidden="true" />
          )}
          <strong>
            {busy
              ? "Extracting documents…"
              : dragging
                ? "Drop your PDFs here"
                : "Drag and drop loan offer PDFs"}
          </strong>
          <span className="text-xs bc-muted">
            Up to 5 PDFs · 5 MB and 12 pages each · {docs.length}/5 added
          </span>
          <label className="btn btn-outline btn-sm bc-file-button">
            {busy ? "Reading PDFs…" : "Browse files"}
            <input
              ref={input}
              type="file"
              multiple
              aria-label="Select loan offer PDFs"
              accept=".pdf,application/pdf"
              disabled={busy || docs.length >= 5}
              onChange={(e) => addFiles(Array.from(e.target.files || []))}
            />
          </label>
        </div>
        {busy && (
          <div role="status" className="bi-stack">
            <p className="text-sm">
              {docs.filter((d) => d.status === "ready" || d.status === "error").length} of{" "}
              {docs.length} processed
            </p>
            <progress
              className="progress progress-primary w-full"
              max={docs.length || 1}
              value={docs.filter((d) => d.status === "ready" || d.status === "error").length}
            />
          </div>
        )}
        {docs.length > 0 && (
          <div className="bc-doc-list" aria-label="Uploaded documents">
            {docs.map((d) => (
              <div key={d.id} className={"bc-doc-item" + (selected === d.id ? " selected" : "")}>
                <button
                  type="button"
                  className="bc-doc-select"
                  onClick={() => setSelected(d.id)}
                  aria-pressed={selected === d.id}
                >
                  {d.status === "error" ? (
                    <CircleAlert size={19} />
                  ) : d.status === "ready" ? (
                    <CheckCircle2 size={19} />
                  ) : (
                    <FileText size={19} />
                  )}
                  <span>
                    <strong>{d.name}</strong>
                    <small>
                      {d.status === "error"
                        ? d.error
                        : d.verified
                          ? "Verified"
                          : d.status === "ready"
                            ? "Ready for review"
                            : d.status === "reading"
                              ? "Extracting…"
                              : "Queued"}
                    </small>
                  </span>
                </button>
                <button
                  className="btn btn-ghost btn-square btn-sm"
                  disabled={busy}
                  aria-label={"Remove " + d.name}
                  onClick={() => setConfirmation({ type: "remove", id: d.id, name: d.name })}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
        {docs.length > 0 && (
          <div className="bc-doc-batch-actions">
            <div>
              <h2>Compare all loan offers</h2>
              <p className="text-xs bc-muted">
                {candidates.length} of {docs.length} documents have complete comparison terms.{" "}
                {verified.length} individually reviewed.
              </p>
              {!busy && !allReady && (
                <p role="alert" className="text-sm">
                  Correct incomplete terms or remove unreadable documents before transferring the
                  batch.
                </p>
              )}
              {!equivalent && (
                <p role="alert" className="text-sm">
                  All offers must have the same principal and tenure. Review the unmatched terms.
                </p>
              )}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !allReady || !equivalent}
              onClick={() => setConfirmation({ type: "transfer" })}
            >
              Review & transfer all {docs.length} offer{docs.length === 1 ? "" : "s"}
            </button>
          </div>
        )}
        <details className="bc-doc-paste">
          <summary>Or paste offer text</summary>
          <label className="bc-field">
            Offer text
            <textarea
              className="textarea w-full min-h-40"
              maxLength={100000}
              disabled={busy}
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
            />
          </label>
          <button
            className="btn btn-primary btn-sm"
            disabled={busy || !paste.trim() || docs.length >= 5}
            onClick={() => addText(paste, "Pasted offer " + (docs.length + 1))}
          >
            Analyze text
          </button>
        </details>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn btn-outline btn-sm"
            disabled={busy || docs.length >= 5}
            onClick={() => addText(sample, "Fictional example")}
          >
            Load fictional example
          </button>
          <button
            className="btn btn-ghost btn-sm"
            disabled={busy || (!docs.length && !paste && !error)}
            onClick={() => setConfirmation({ type: "clear" })}
          >
            Clear
          </button>
        </div>
        {error && (
          <p role="alert" className="bc-notice">
            {error}
          </p>
        )}
      </section>
      {current?.status === "error" && (
        <section className="bc-panel">
          <p role="alert">{current.error}</p>
        </section>
      )}
      {current?.status === "ready" && (
        <section className="bc-panel bi-panel" data-testid="document-findings">
          <div className="flex gap-2 items-center">
            <FileText size={20} className="text-primary" />
            <h2>Detected terms — verify against the original</h2>
          </div>
          <p className="text-xs bc-muted">{current.name}</p>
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
                {current.rows.map((row) => (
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
          <details>
            <summary className="text-sm">View extracted text</summary>
            <pre className="whitespace-pre-wrap break-all text-xs mt-2 max-h-64 overflow-auto">
              {current.text}
            </pre>
          </details>
          <h2>Review comparison terms</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["name", "Lender name"],
              ["amount", "Principal (₹)"],
              ["tenure", "Tenure (months)"],
              ["rate", "Annual fixed interest (%)"],
              ["fee", "All upfront fees (₹)"],
            ].map(([key, label]) => (
              <label key={key} className="bc-field">
                {label}
                <input
                  className="input w-full"
                  type={key === "name" ? "text" : "number"}
                  step="any"
                  min="0"
                  maxLength={key === "name" ? 80 : undefined}
                  value={current.terms[key]}
                  onChange={(e) =>
                    patch(current.id, {
                      terms: { ...current.terms, [key]: e.target.value },
                      verified: false,
                    })
                  }
                />
              </label>
            ))}
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="checkbox checkbox-sm"
              disabled={!validTerms(current.terms)}
              checked={current.verified}
              onChange={(e) => patch(current.id, { verified: e.target.checked })}
            />
            I verified these terms against the PDF, including fixed interest, principal, tenure and
            all upfront charges.
          </label>
          <p className="text-xs bc-muted">
            Pattern extraction may misread values. Scanned PDFs require manual text. The comparison
            uses fixed-rate loans with equal amount and tenure.
          </p>
        </section>
      )}
      <ConfirmDialog
        open={confirmation !== null}
        title={
          confirmation?.type === "remove"
            ? "Remove document?"
            : confirmation?.type === "clear"
              ? "Clear document review?"
              : "Review and transfer all offers?"
        }
        description={
          confirmation?.type === "remove"
            ? "Remove " +
              confirmation.name +
              " and its extracted terms from this review? The original PDF on your device will not be deleted."
            : confirmation?.type === "clear"
              ? "All " +
                docs.length +
                " documents, extracted terms and unsaved edits will be cleared. Your original files will remain on your device."
              : "Check the following extracted values against your original documents. Confirming means you have verified every listed offer, including fixed interest and all upfront charges. The current document review will close."
        }
        details={
          confirmation?.type === "transfer" ? (
            <div className="overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th>Lender</th>
                    <th>Principal</th>
                    <th>Months</th>
                    <th>Rate</th>
                    <th>Fees</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((d) => (
                    <tr key={d.id}>
                      <td>{d.terms.name}</td>
                      <td>₹{Number(d.terms.amount).toLocaleString("en-IN")}</td>
                      <td>{d.terms.tenure}</td>
                      <td>{d.terms.rate}%</td>
                      <td>₹{Number(d.terms.fee).toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null
        }
        wide={confirmation?.type === "transfer"}
        busy={busy}
        confirmLabel={
          confirmation?.type === "remove"
            ? "Remove document"
            : confirmation?.type === "clear"
              ? "Clear all"
              : "Confirm & compare offers"
        }
        danger={confirmation?.type !== "transfer"}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          if (busy || !confirmation) return;
          const action = confirmation;
          setConfirmation(null);
          if (action.type === "remove") remove(action.id);
          else if (action.type === "clear") clear();
          else if (action.type === "transfer") transfer();
        }}
      />
    </div>
  );
}
