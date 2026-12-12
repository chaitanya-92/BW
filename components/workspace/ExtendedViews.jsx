"use client";
import { ConfirmDialog } from "../ui/Feedback";
import { ContentSkeleton } from "../ui/ContentSkeleton";
import { notify } from "../ui/toast";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { api, currency } from "./api";
import { AccountSettings } from "./ConnectedViews";

function Panel({ children }) {
  return <section className="bc-panel">{children}</section>;
}
function ErrorBox({ error }) {
  return error ? (
    <div role="alert" className="bc-notice mt-3">
      {error}
    </div>
  ) : null;
}
function useRows(path) {
  const [rows, setRows] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    api(path)
      .then((v) => {
        if (live) setRows(v);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [path]);
  return { rows, setRows, error, setError };
}

function SavedComparisonGroups() {
  const { rows, setRows, error, setError } = useRows("comparisons");
  const [pending, setPending] = useState(null),
    [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    try {
      await api("comparisons/" + pending, { method: "DELETE" });
      setRows((old) => old.filter((row) => row.id !== pending));
      setPending(null);
      notify("Comparison deleted.");
    } catch (e) {
      setError(e.message);
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel>
      <div className="flex flex-wrap justify-between gap-2">
        <h2>Multi-lender comparison history</h2>
        <Link className="btn btn-primary btn-sm" href="/multi-offers">
          Compare lenders
        </Link>
      </div>
      <ErrorBox error={error} />
      {!rows && !error && <ContentSkeleton kind="table" label="Loading comparisons…" />}
      {rows?.length === 0 && (
        <p className="bc-muted mt-3">No saved multi-lender comparisons yet.</p>
      )}
      {rows?.length > 0 && (
        <div className="overflow-x-auto mt-3">
          <table className="table">
            <thead>
              <tr>
                <th>Comparison</th>
                <th>Amount</th>
                <th>Offers</th>
                <th>Comparison outcome</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    #{row.id}
                    <small className="block bc-muted">
                      {new Date(row.createdAt).toLocaleDateString("en-IN")}
                    </small>
                  </td>
                  <td>{currency(row.result.amount)}</td>
                  <td>{row.result.offers.length}</td>
                  <td>
                    {row.result.mode === "cost_only" ? "Lowest cost: " : ""}
                    {row.result.offers.find((o) => o.offerId === row.result.bestOfferId)?.name ||
                      "No suitable offer"}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        className="btn btn-outline btn-xs"
                        href={"/multi-offers?comparison=" + row.id}
                      >
                        Open comparison
                      </Link>
                      <button
                        className="btn btn-ghost btn-xs"
                        disabled={busy}
                        onClick={() => setPending(row.id)}
                      >
                        Remove comparison
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        open={pending !== null}
        title="Delete comparison?"
        description="The saved comparison and its AI explanation will be removed. Uploaded PDFs will remain in your library."
        danger
        confirmLabel="Delete comparison"
        busy={busy}
        onCancel={() => setPending(null)}
        onConfirm={remove}
      />
    </Panel>
  );
}

export function SavedOffers() {
  const { rows, setRows, error, setError } = useRows("offers");
  const [busy, setBusy] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  async function remove(id) {
    setBusy(id);
    try {
      await api("offers/" + id, { method: "DELETE" });
      setRows((old) => old.filter((x) => x.id !== id));
      notify("Saved offer deleted.");
      setPendingDelete(null);
    } catch (e) {
      notify(e.message, "error");
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="bi-stack">
      <SavedComparisonGroups />
      <Panel>
        <div className="flex justify-between flex-wrap gap-2">
          <h2>Saved lender comparisons</h2>
          <Link href="/offers" className="btn btn-primary btn-sm">
            New comparison
          </Link>
        </div>
        <ErrorBox error={error} />
        {!rows && !error && <ContentSkeleton label="Loading saved offers…" kind="table" />}
        {rows?.length === 0 && (
          <p className="mt-4">No saved offers. Compare terms against a saved assessment.</p>
        )}
        {rows?.length > 0 && (
          <div className="overflow-x-auto mt-4">
            <table className="table">
              <thead>
                <tr>
                  <th>Assessment</th>
                  <th>Amount</th>
                  <th>Rate / tenure</th>
                  <th>EMI</th>
                  <th>Total incl. fees</th>
                  <th>Interest vs benchmark</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link className="link" href={"/results?id=" + o.assessmentId}>
                        #{o.assessmentId}
                      </Link>
                    </td>
                    <td>{currency(o.terms.amount)}</td>
                    <td>
                      {o.terms.rate}% · {o.terms.tenure}m
                    </td>
                    <td>{currency(o.comparison.offerEmi)}</td>
                    <td>{currency(o.comparison.offerTotal)}</td>
                    <td>{currency(o.comparison.interestDifference)}</td>
                    <td>
                      <button
                        className="btn btn-outline btn-xs"
                        disabled={busy === o.id}
                        onClick={() => setPendingDelete(o.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <ConfirmDialog
          open={pendingDelete !== null}
          title="Delete saved offer?"
          description="This saved comparison will be permanently removed."
          confirmLabel="Delete offer"
          danger
          busy={busy !== null}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => remove(pendingDelete)}
        />
        <p className="text-xs mt-3 bc-muted">
          Compare total costs only for equivalent loan amounts and terms. Benchmark rates are
          project assumptions.
        </p>
      </Panel>
    </div>
  );
}

function QuestionEditor({ question, onSaved }) {
  const [draft, setDraft] = useState(question),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const rows = await api("admin/questions", { method: "POST", data: draft });
      onSaved(rows);
      setSaved(true);
      notify("Question updated.");
    } catch (e) {
      notify(e.message, "error");
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="bc-panel grid gap-2" onSubmit={submit}>
      <div className="flex justify-between gap-2">
        <strong>{question.key}</strong>
        <span className="text-xs bc-muted">
          {question.branch || "All profiles"} · {question.optional ? "Optional" : "Required"}
        </span>
      </div>
      <label className="bc-field">
        Question label
        <input
          className="input w-full"
          value={draft.label}
          required
          maxLength={150}
          onChange={(e) => setDraft({ ...draft, label: e.target.value })}
        />
      </label>
      <label className="bc-field">
        Help text
        <textarea
          className="textarea w-full"
          value={draft.help}
          maxLength={500}
          onChange={(e) => setDraft({ ...draft, help: e.target.value })}
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="checkbox checkbox-sm"
          checked={draft.active}
          disabled={!question.optional}
          onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
        />{" "}
        Active
      </label>
      <ErrorBox error={error} />
      <div className="flex items-center gap-3">
        <button className="btn btn-primary btn-sm" disabled={busy}>
          Save question
        </button>
        {saved && (
          <span role="status" className="text-xs text-primary">
            Saved
          </span>
        )}
      </div>
    </form>
  );
}
export function QuestionManager() {
  const { rows, setRows, error } = useRows("admin/questions");
  return (
    <div className="grid gap-3">
      <Panel>
        <h2>Adaptive question definitions</h2>
        <p className="text-sm mt-2">
          Manage wording, help and optional visibility. Required inputs, keys and branching remain
          fixed to protect financial calculations.
        </p>
        <ErrorBox error={error} />
      </Panel>
      {!rows && !error && <ContentSkeleton label="Loading definitions…" kind="list" />}
      <div className="grid gap-3 lg:grid-cols-2">
        {rows?.map((q) => (
          <QuestionEditor key={q.key} question={q} onSaved={setRows} />
        ))}
      </div>
    </div>
  );
}

export function AdvancedCalculator() {
  const [inputs, setInputs] = useState({
    amount: "300000",
    rate: "12",
    tenure: "36",
    fee: "0",
    extra: "0",
  });
  const p = Number(inputs.amount),
    r = Number(inputs.rate) / 1200,
    n = Number(inputs.tenure),
    fee = Number(inputs.fee),
    extra = Number(inputs.extra);
  const valid =
    Object.values(inputs).every((s) => s.trim() !== "" && Number.isFinite(Number(s))) &&
    p > 0 &&
    p <= 1e9 &&
    r >= 0 &&
    r <= 100 / 1200 &&
    Number.isInteger(n) &&
    n >= 1 &&
    n <= 600 &&
    fee >= 0 &&
    fee < p &&
    extra >= 0 &&
    extra <= 1e9;
  const schedule = useMemo(() => {
    if (!valid) return null;
    const emi = r === 0 ? p / n : (p * r) / -Math.expm1(-n * Math.log1p(r));
    let balance = p,
      totalInterest = 0;
    const rows = [];
    for (let month = 1; month <= n && balance > 0.000001; month++) {
      const interest = balance * r;
      const principal = Math.min(balance, Math.max(0, emi + extra - interest));
      balance = Math.max(0, balance - principal);
      totalInterest += interest;
      rows.push({ month, interest, principal, payment: principal + interest, balance });
    }
    return { emi, rows, totalInterest, baseInterest: emi * n - p };
  }, [valid, p, r, n, extra]);
  function csv() {
    if (!schedule) return;
    const data = [
      "Month,Payment,Principal,Interest,Balance",
      ...schedule.rows.map((row) =>
        [
          row.month,
          row.payment.toFixed(2),
          row.principal.toFixed(2),
          row.interest.toFixed(2),
          row.balance.toFixed(2),
        ].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([data], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "repayment-schedule.csv";
    a.click();
    notify("Repayment schedule ready.");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel>
          <h2>Loan details</h2>
          <div className="grid gap-3 mt-4 sm:grid-cols-2">
            {[
              ["amount", "Amount (₹)"],
              ["rate", "Annual rate (%)"],
              ["tenure", "Tenure (months)"],
              ["fee", "Upfront fee (₹)"],
              ["extra", "Monthly extra repayment (₹)"],
            ].map(([key, label]) => (
              <label className="bc-field" key={key}>
                {label}
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="input w-full"
                  value={inputs[key]}
                  onChange={(e) => setInputs((old) => ({ ...old, [key]: e.target.value }))}
                />
              </label>
            ))}
          </div>
          <p className="text-xs bc-muted mt-3">
            Fixed-rate amortization; extra payments start in month one and reduce principal. No
            prepayment penalties modeled.
          </p>
        </Panel>
        <Panel>
          <h2>Repayment estimate</h2>
          {!schedule ? (
            <div role="alert" className="bc-notice mt-3">
              Enter valid loan terms (1–600 months, 0–100% annual rate, fee below principal).
            </div>
          ) : (
            <div className="grid gap-3 mt-3 sm:grid-cols-2">
              {[
                ["Monthly EMI", currency(schedule.emi)],
                ["Total interest", currency(schedule.totalInterest)],
                ["Total incl. fee", currency(p + schedule.totalInterest + fee)],
                [
                  "Interest saved",
                  currency(Math.max(0, schedule.baseInterest - schedule.totalInterest)),
                ],
                ["Months to repay", schedule.rows.length],
                ["Months saved", n - schedule.rows.length],
              ].map(([label, value]) => (
                <div key={label} className="bc-notice">
                  <p className="text-xs">{label}</p>
                  <strong className="text-xl text-primary">{value}</strong>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
      {schedule && (
        <>
          <Panel>
            <h2>Outstanding principal</h2>
            <svg
              role="img"
              aria-label="Remaining balance over time"
              viewBox="0 0 600 160"
              className="w-full max-h-64 mt-3"
            >
              <path d="M20 10V140H580" stroke="currentColor" opacity=".2" fill="none" />
              <polyline
                fill="none"
                stroke="#2D705A"
                strokeWidth="2.5"
                points={[
                  [20, 10],
                  ...schedule.rows.map((row, i) => [
                    20 + ((i + 1) / n) * 560,
                    10 + (1 - row.balance / p) * 130,
                  ]),
                ]
                  .map((pair) => pair.join(","))
                  .join(" ")}
              />
              <text x="20" y="155" fontSize="10" fill="currentColor">
                Start
              </text>
              <text x="580" y="155" textAnchor="end" fontSize="10" fill="currentColor">
                {n} months
              </text>
            </svg>
          </Panel>
          <Panel>
            <div className="flex justify-between gap-2">
              <h2>Amortization schedule</h2>
              <button className="btn btn-outline btn-sm" onClick={csv}>
                Download CSV
              </button>
            </div>
            <div className="overflow-auto max-h-96 mt-3">
              <table className="table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Payment</th>
                    <th>Principal</th>
                    <th>Interest</th>
                    <th>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {schedule.rows.map((row) => (
                    <tr key={row.month}>
                      <td>{row.month}</td>
                      {["payment", "principal", "interest", "balance"].map((k) => (
                        <td key={k}>{currency(row[k])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

export function SettingsPanel() {
  const [prefs, setPrefs] = useState({ mode: "sidebar", intensity: 70, labels: true });
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    try {
      setPrefs((old) => ({
        ...old,
        ...JSON.parse(localStorage.getItem("bc-workspace-appearance") || "{}"),
      }));
    } catch {}
  }, []);
  function save() {
    try {
      localStorage.setItem("bc-workspace-appearance", JSON.stringify(prefs));
      setSaved(true);
      window.dispatchEvent(new CustomEvent("bc:appearance", { detail: prefs }));
      notify("Workspace preferences saved.");
    } catch {
      notify("Could not save workspace preferences.", "error");
    }
  }
  return (
    <div className="grid gap-3">
      <AccountSettings />
      <Panel>
        <h2>Workspace preferences</h2>
        <div className="grid gap-4 mt-4">
          <fieldset>
            <legend className="text-sm">Navigation style</legend>
            <div className="flex gap-2 mt-2">
              {["sidebar", "dock"].map((mode) => (
                <button
                  key={mode}
                  className={"btn btn-sm " + (prefs.mode === mode ? "btn-primary" : "btn-outline")}
                  onClick={() => setPrefs({ ...prefs, mode })}
                >
                  {mode === "sidebar" ? "Sidebar" : "Dock"}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="bc-field">
            Animation intensity: {prefs.intensity}%
            <input
              className="range range-primary range-sm"
              type="range"
              min="0"
              max="100"
              step="10"
              value={prefs.intensity}
              onChange={(e) => setPrefs({ ...prefs, intensity: Number(e.target.value) })}
            />
          </label>
          <label className="flex gap-2 items-center text-sm">
            <input
              type="checkbox"
              className="checkbox checkbox-sm"
              checked={prefs.labels}
              onChange={(e) => setPrefs({ ...prefs, labels: e.target.checked })}
            />{" "}
            Show dock labels
          </label>
          <button className="btn btn-primary btn-sm w-fit" onClick={save}>
            Apply preferences
          </button>
          {saved && <p role="status">Saved</p>}
        </div>
      </Panel>
    </div>
  );
}
