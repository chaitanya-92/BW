"use client";
import { notify } from "../ui/toast";
import { ContentSkeleton } from "../ui/ContentSkeleton";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, currency, guestResult } from "./api";
import SelectControl from "../ui/SelectControl";

export default function OfferView() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [guest, setGuest] = useState(null);
  const [selected, setSelected] = useState("");
  const [terms, setTerms] = useState({ amount: "300000", rate: "12", tenure: "36", fee: "0" });
  const [output, setOutput] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    const local = guestResult();
    setGuest(local);
    api("assessments")
      .then((rows) => {
        if (!live) return;
        setRecords(rows);
        if (rows.length) {
          setSelected(String(rows[0].id));
          setTerms((old) => ({
            ...old,
            amount: String(rows[0].answers.amount),
            tenure: String(rows[0].answers.tenure),
          }));
        } else if (local) setSelected("guest");
      })
      .catch(() => {
        if (live && local) setSelected("guest");
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, []);

  async function compare(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setOutput(null);
    try {
      const data = {
        ...terms,
        ...(selected === "guest" ? { answers: guest.answers } : { assessmentId: Number(selected) }),
      };
      const result = await api("offers/compare", { method: "POST", data });
      setOutput(result);
      notify(result.id ? "Offer compared and saved." : "Offer comparison ready.");
    } catch (e) {
      notify(e.message, "error");
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const c = output?.comparison;
  if (loading) return <ContentSkeleton kind="form" label="Loading loan assessment…" />;
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <section className="bc-panel">
        <h2>Lender offer</h2>
        <p className="text-sm mt-2">
          Compare actual terms with the indicative benchmark from your assessment.
        </p>
        <form onSubmit={compare} className="grid gap-3 mt-4">
          <div className="bc-field">
            <span>Assessment</span>
            <SelectControl
              label="Assessment"
              value={selected}
              placeholder="Select an assessment"
              options={[
                ...(guest ? [{ value: "guest", label: "Current guest assessment" }] : []),
                ...records.map((row) => ({
                  value: String(row.id),
                  label:
                    "#" +
                    row.id +
                    " · " +
                    currency(row.answers.amount) +
                    " · " +
                    row.result.verdict,
                })),
              ]}
              onChange={(value) => {
                setSelected(value);
                setOutput(null);
              }}
            />
          </div>
          {!selected && (
            <div className="bc-notice">
              Complete an assessment first.{" "}
              <Link href="/assessment" className="link link-primary">
                Start assessment
              </Link>
            </div>
          )}
          {[
            ["amount", "Offered amount (₹)", 1],
            ["rate", "Annual interest (%)", 0],
            ["tenure", "Tenure (months)", 1],
            ["fee", "Upfront fees (₹)", 0],
          ].map(([key, label, min]) => (
            <label className="bc-field" key={key}>
              {label}
              <input
                className="input"
                type="number"
                required
                min={min}
                step={key === "tenure" ? "1" : "any"}
                value={terms[key]}
                onChange={(e) => setTerms((old) => ({ ...old, [key]: e.target.value }))}
              />
            </label>
          ))}
          {error && (
            <div className="bc-notice" role="alert">
              {error}
            </div>
          )}
          <button className="btn btn-primary" disabled={!selected || busy}>
            {busy ? "Comparing…" : "Compare offer"}
          </button>
        </form>
      </section>
      <section className="bc-panel">
        <h2>Repayment comparison</h2>
        {!c ? (
          <p className="mt-3">Enter the offer terms to calculate a comparison.</p>
        ) : (
          <div className="grid gap-3 mt-4" data-testid="offer-result">
            {[
              ["Offer EMI", currency(c.offerEmi)],
              ["Indicative benchmark EMI", currency(c.benchmarkEmi)],
              ["Offer total including fees", currency(c.offerTotal)],
              ["Offer interest", currency(c.offerInterest)],
              ["Benchmark interest", currency(c.benchmarkInterest)],
              ["Interest difference (offer minus benchmark)", currency(c.interestDifference)],
              ["Safe EMI from assessment", currency(c.safeEmi)],
              ["Indicative interest band", c.rateBand.join("–") + "%"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 border-b border-base-300 pb-2">
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
            <div className="bc-notice">
              {c.fitsSafeEmi
                ? "Offer EMI fits the assessment's modeled safe ceiling."
                : "Offer EMI exceeds the assessment's modeled safe ceiling."}
            </div>
            <p className="text-xs">{c.disclaimer}</p>
            <p className="text-xs">
              {output.id
                ? "Comparison saved to your assessment."
                : "Guest comparison is not saved."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
