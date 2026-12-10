"use client";
import { notify } from "../ui/toast";
import { ReadinessCard, DecisionTrace } from "./IntelligenceViews";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Printer, Trash2, Users } from "lucide-react";
import { api, currency, guestResult, clearGuestResult } from "./api";

function Notice({ children }) {
  return (
    <div className="bc-notice" role="status">
      {children}
    </div>
  );
}
function Panel({ children }) {
  return <section className="bc-panel">{children}</section>;
}
function ErrorMessage({ error }) {
  return error ? (
    <div className="bc-notice mt-3" role="alert">
      {error}
    </div>
  ) : null;
}
function useRemote(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api(path)
      .then((v) => {
        if (active) setData(v);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [path]);
  return { data, setData, error, setError };
}

export function AccountForm({ register }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(register ? "register" : "login", {
        method: "POST",
        data: { name, email, password },
      });
      notify(register ? "Account created successfully." : "Signed in successfully.");
      clearGuestResult();
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      notify(e.message, "error");
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="bc-auth">
      <Panel>
        <h2>{register ? "Create an account" : "Welcome back"}</h2>
        <p className="text-sm mt-2">Save and revisit your borrowing assessments.</p>
        <form className="space-y-4 mt-5" onSubmit={submit}>
          {register && (
            <label className="bc-field">
              Full name
              <input
                className="input"
                autoComplete="name"
                required
                maxLength={150}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}
          <label className="bc-field">
            Email
            <input
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="bc-field">
            Password
            <input
              className="input"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              required
              minLength={register ? 8 : 1}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <ErrorMessage error={error} />
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy ? "Submitting…" : register ? "Register" : "Sign in"}
          </button>
        </form>
        <Link
          className="link link-primary text-xs mt-4 inline-block"
          href={register ? "/login" : "/register"}
        >
          {register ? "Already registered? Sign in" : "New here? Create an account"}
        </Link>
      </Panel>
    </div>
  );
}

export function ResultView() {
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const id = new URLSearchParams(window.location.search).get("id");
    async function load() {
      try {
        if (id) return await api("assessments/" + encodeURIComponent(id));
        const local = guestResult();
        if (local) return local;
        const rows = await api("assessments");
        return rows[0] || null;
      } catch (e) {
        if (e.status === 401) return null;
        throw e;
      }
    }
    load()
      .then((v) => {
        if (active) setRecord(v);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  if (loading) return <Notice>Loading assessment…</Notice>;
  if (!record)
    return (
      <>
        <ErrorMessage error={error} />
        <Panel>
          <h2>No calculated result</h2>
          <p>Start a new assessment to generate a report.</p>
          <Link className="btn btn-primary mt-4" href="/assessment">
            New assessment
          </Link>
        </Panel>
      </>
    );
  const r = record.result;
  async function downloadPdf() {
    try {
      const csrf = await fetch("/api/csrf", { cache: "no-store" });
      const token = (await csrf.json()).csrfToken;
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRFToken": token },
        body: JSON.stringify(record.id ? { assessmentId: record.id } : { answers: record.answers }),
      });
      if (!res.ok) throw Error("Unable to generate report.");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = "borrower-assessment.pdf";
      a.click();
      notify("PDF report ready.");
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      notify(e.message, "error");
      setError(e.message);
    }
  }
  const metrics = [
    ["Borrower-safe amount", currency(r.safeAmount)],
    ["Lender-side estimate", currency(r.lenderAmount)],
    ["Requested EMI", currency(r.requestedEmi)],
    ["Safe monthly EMI", currency(r.safeEmi)],
    ["Indicative rate band", r.rateBand.join("–") + "%"],
    ["Indicative APR (" + (r.processingFeePercent ?? 1) + "% fee)", r.aprBand.join("–") + "%"],
  ];
  return (
    <div className="grid gap-3" data-testid="assessment-result">
      <ErrorMessage error={error} />
      <Panel>
        <div className="flex flex-wrap justify-between gap-3 items-center">
          <div>
            <p className="text-xs bc-muted">
              BORROWING VERDICT · RULE VERSION {record.ruleVersion}
            </p>
            <h2 className="text-2xl font-semibold mt-1">{r.verdict}</h2>
            <p className="mt-2">{r.reason}</p>
            <p className="text-xs mt-1">
              Confidence: {r.confidence} · Recommended amount: {currency(r.recommendedAmount)}
            </p>
          </div>
          <div className="flex gap-2 no-print">
            <button className="btn btn-outline btn-sm" onClick={() => window.print()}>
              <Printer size={15} /> Print
            </button>
            <button className="btn btn-primary btn-sm" onClick={downloadPdf}>
              Download PDF
            </button>
          </div>
        </div>
      </Panel>
      <div className="bc-cards">
        {metrics.map(([label, value]) => (
          <Panel key={label}>
            <p className="text-xs">{label}</p>
            <div className="text-xl font-semibold text-primary mt-2">{value}</div>
          </Panel>
        ))}
      </div>
      <ReadinessCard readiness={r.readiness} />
      <DecisionTrace result={r} />
      <Panel>
        <h2>Affordability comparison</h2>
        {r.explanation && (
          <div className="grid gap-2 sm:grid-cols-3 mt-3">
            {[
              ["FOIR-based headroom", currency(r.explanation.foirHeadroom)],
              ["Cash-flow headroom", currency(r.explanation.cashFlowHeadroom)],
              ["Safety reserve", currency(r.explanation.safetyBuffer)],
            ].map(([label, value]) => (
              <div key={label} className="bc-notice">
                <p className="text-xs">{label}</p>
                <strong>{value}</strong>
              </div>
            ))}
            <p className="sm:col-span-3 text-xs bc-muted">
              Limiting factor: {r.explanation.limitingFactor}. The safe ceiling is the lower of the
              two headroom values.
              {r.explanation.distressOverride ? " Distress override triggered." : ""}
            </p>
          </div>
        )}
        {r.confidenceDetail && (
          <details className="mt-3 text-sm">
            <summary>Confidence inputs · {r.confidenceDetail.completeness}% complete</summary>
            <p className="mt-2">
              Missing or unknown: {r.confidenceDetail.missing.join(", ") || "None"}
            </p>
          </details>
        )}
        <div className="grid gap-2 sm:grid-cols-3 mt-3">
          {[
            ["Income", currency(r.normalizedIncome)],
            ["FOIR cap", r.safeFoir + "%"],
            [
              "Remaining cash after proposed EMI",
              currency(
                r.normalizedIncome - record.answers.expenses - record.answers.emi - r.requestedEmi,
              ),
            ],
          ].map(([label, value]) => (
            <div key={label} className="bc-notice">
              <p className="text-xs">{label}</p>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <p className="text-xs mt-1">
          Normalized income {currency(r.normalizedIncome)} · Current FOIR{" "}
          {r.currentFoir ?? (record.answers.emi / r.normalizedIncome * 100).toFixed(2)}% · Proposed FOIR{" "}
          {r.foir}% · Product: {r.product}
        </p>
        {[
          ["Requested EMI", r.requestedEmi],
          ["Safe ceiling", r.safeEmi],
          ["Indicative lender ceiling", r.lenderEmi],
        ].map(([label, value]) => (
          <div className="mt-3" key={label}>
            <div className="flex justify-between text-sm">
              <span>{label}</span>
              <strong>{currency(value)}</strong>
            </div>
            <progress
              className="progress progress-primary w-full"
              aria-label={label}
              value={value}
              max={Math.max(1, r.requestedEmi, r.lenderEmi, r.safeEmi)}
            />
          </div>
        ))}
      </Panel>
      <div className="grid gap-3 md:grid-cols-2">
        <Panel>
          <h2>Stress test</h2>
          <p className="mt-3">
            {r.assumptions?.incomeDrop ?? 15}% income reduction: safe EMI{" "}
            {currency(r.stressIncomeSafeEmi)}
          </p>
          <p className="mt-2">
            {r.assumptions?.rateRise ?? 2} percentage point rate increase: EMI{" "}
            {currency(r.stressRateEmi)}
          </p>
        </Panel>
        <Panel>
          <h2>Negotiation card</h2>
          <ul className="list-disc pl-5 mt-2 space-y-2">
            {r.negotiation.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel>
        <h2>Tenure comparison</h2>
        <div className="overflow-x-auto mt-3">
          <table className="table">
            <thead>
              <tr>
                <th>Months</th>
                <th>EMI</th>
                <th>Interest</th>
                <th>Safe amount</th>
              </tr>
            </thead>
            <tbody>
              {r.tenures.map((t) => (
                <tr key={t.months}>
                  <td>{t.months}</td>
                  <td>{currency(t.emi)}</td>
                  <td>{currency(t.interest)}</td>
                  <td>{currency(t.safeAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Notice>
        {r.disclaimer}{" "}
        {record.id
          ? "Saved to your account."
          : "Guest result is stored temporarily in this browser tab; sign in before a new assessment to save it."}
      </Notice>
      <div className="flex gap-2 flex-wrap no-print">
        <Link href="/assessment" className="btn btn-primary">
          New assessment <ArrowRight size={15} />
        </Link>
        <Link href="/offers" className="btn btn-outline">
          Compare a lender offer
        </Link>
      </div>
    </div>
  );
}

export function HistoryView() {
  const { data, setData, error, setError } = useRemote("assessments");
  const [busy, setBusy] = useState(null);
  async function remove(id) {
    if (!window.confirm("Delete this assessment permanently?")) return;
    setBusy(id);
    try {
      await api("assessments/" + id, { method: "DELETE" });
      setData((rows) => rows.filter((row) => row.id !== id));
      notify("Assessment deleted.");
    } catch (e) {
      notify(e.message, "error");
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }
  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Saved assessments</h2>
        <Link className="btn btn-primary btn-sm" href="/assessment">
          New assessment
        </Link>
      </div>
      <ErrorMessage error={error} />
      {!data && !error && <p className="mt-3">Loading assessments…</p>}
      {error && (
        <Link href="/login" className="btn btn-outline btn-sm mt-3">
          Sign in
        </Link>
      )}
      {data?.length === 0 && <p className="mt-3">No saved assessments yet.</p>}
      {data?.length > 0 && (
        <div className="overflow-x-auto mt-3">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Amount</th>
                <th>Verdict</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.id}>
                  <td>{new Date(row.createdAt).toLocaleDateString("en-IN")}</td>
                  <td>{currency(row.answers.amount)}</td>
                  <td>{row.result.verdict}</td>
                  <td>
                    <div className="flex gap-2">
                      <Link href={"/results?id=" + row.id} className="btn btn-outline btn-xs">
                        View
                      </Link>
                      <button
                        className="btn btn-ghost btn-xs"
                        aria-label="Delete assessment"
                        disabled={busy === row.id}
                        onClick={() => remove(row.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

export function PersonasView() {
  const router = useRouter();
  const { data, error } = useRemote("personas");
  function choose(persona) {
    try {
      sessionStorage.setItem("bc-persona-input", JSON.stringify(persona.answers));
    } catch {}
    notify("Demo profile loaded.", "info");
    router.push("/assessment");
  }
  return (
    <>
      <ErrorMessage error={error} />
      {!data && !error && <Notice>Loading sample profiles…</Notice>}
      <div className="bc-cards">
        {data?.map((p) => (
          <Panel key={p.id}>
            <div className="bc-icon-tile">
              <Users size={19} />
            </div>
            <h3>{p.name}</h3>
            <p className="mt-2 text-xs">{p.description}</p>
            <button className="btn btn-outline btn-sm mt-4" onClick={() => choose(p)}>
              Load persona <ArrowRight size={14} />
            </button>
          </Panel>
        ))}
      </div>
      {data?.length === 0 && <Notice>No active demo personas.</Notice>}
    </>
  );
}

export function AdminView({ route }) {
  const rules = route === "admin/rules";
  const { data, setData, error, setError } = useRemote(rules ? "admin/rules" : "admin/reports");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");
  async function publish() {
    setBusy(true);
    setSaved("");
    setError("");
    try {
      setData(
        await api("admin/rules", {
          method: "POST",
          data: {
            version: data.version,
            caps: data.caps,
            rateBands: data.rateBands,
            thresholds: data.thresholds,
          },
        }),
      );
      setSaved("New rule version published.");
      notify("New rule version published.");
    } catch (e) {
      notify(e.message, "error");
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (error && !data)
    return (
      <>
        <ErrorMessage error={error} />
        <Link href="/login" className="btn btn-outline mt-3">
          Sign in as administrator
        </Link>
      </>
    );
  if (!data) return <Notice>Loading administrator tools…</Notice>;
  const adminUrl = process.env.NEXT_PUBLIC_BC_DJANGO_ADMIN_URL || "http://127.0.0.1:8000/admin/";
  return (
    <div className="grid gap-3">
      {rules ? (
        <Panel>
          <h2>Financial rule version {data.version}</h2>
          <p className="text-xs mt-2">
            Publishing creates a new rule version; existing results are unchanged.
          </p>
          <div className="overflow-x-auto mt-3">
            <table className="table">
              <thead>
                <tr>
                  <th>Employment</th>
                  <th>Safe %</th>
                  <th>Lender %</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(data.caps).map(([name, pair]) => (
                  <tr key={name}>
                    <td>{name}</td>
                    {pair.map((value, index) => (
                      <td key={index}>
                        <input
                          aria-label={name + (index === 0 ? " safe cap" : " lender cap")}
                          type="number"
                          min="20"
                          max="80"
                          className="input"
                          value={value}
                          onChange={(e) =>
                            setData((old) => ({
                              ...old,
                              caps: {
                                ...old.caps,
                                [name]: old.caps[name].map((v, i) =>
                                  i === index ? Number(e.target.value) : v,
                                ),
                              },
                            }))
                          }
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="mt-5 font-semibold">Indicative annual rate bands</h3>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Profile</th>
                  <th>Minimum %</th>
                  <th>Maximum %</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(data.rateBands || {}).map(([name, pair]) => (
                  <tr key={name}>
                    <td>{name}</td>
                    {pair.map((value, index) => (
                      <td key={index}>
                        <input
                          className="input"
                          type="number"
                          min="0"
                          max="80"
                          step=".1"
                          aria-label={name + (index ? " maximum rate" : " minimum rate")}
                          value={value}
                          onChange={(e) =>
                            setData((old) => ({
                              ...old,
                              rateBands: {
                                ...old.rateBands,
                                [name]: old.rateBands[name].map((v, i) =>
                                  i === index ? Number(e.target.value) : v,
                                ),
                              },
                            }))
                          }
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="mt-5 font-semibold">Decision thresholds and stress assumptions</h3>
          <div className="grid gap-3 sm:grid-cols-2 mt-3">
            {[
              ["safetyBuffer", "Income safety reserve (%)"],
              ["largeLoan", "Large loan threshold (INR)"],
              ["collateralMultiple", "Collateral multiple"],
              ["securedLtv", "Maximum secured LTV (%)"],
              ["incomeDrop", "Stress income reduction (%)"],
              ["rateRise", "Stress rate rise (percentage points)"],
              ["processingFee", "Modeled processing fee (%)"],
            ].map(([key, label]) => (
              <label key={key} className="bc-field">
                {label}
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="input w-full"
                  value={data.thresholds?.[key] ?? ""}
                  onChange={(e) =>
                    setData((old) => ({
                      ...old,
                      thresholds: { ...old.thresholds, [key]: Number(e.target.value) },
                    }))
                  }
                />
              </label>
            ))}
          </div>
          <p className="text-xs bc-muted mt-3">
            All values are educational assumptions. Changes affect new assessments only.
          </p>
          <button className="btn btn-primary mt-3" disabled={busy} onClick={publish}>
            Publish new version
          </button>
          <ErrorMessage error={error} />
          {saved && <Notice>{saved}</Notice>}
          <details className="mt-4">
            <summary>Rule version history</summary>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Version</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {data.history?.map((row) => (
                    <tr key={row.version}>
                      <td>{row.version}</td>
                      <td>{new Date(row.created_at).toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </Panel>
      ) : (
        <div className="bc-cards">
          {Object.entries(data).map(([label, value]) => (
            <Panel key={label}>
              <h3 className="capitalize">{label}</h3>
              <div className="text-2xl mt-2 text-primary">{value}</div>
            </Panel>
          ))}
        </div>
      )}
      <Panel>
        <h2>Administrator tools</h2>
        <p className="mt-2">
          Manage users and demo personas using Django Admin. Question wording and optional
          visibility can be edited in Question management.
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <Link href="/admin/questions" className="btn btn-outline btn-sm">
            Questions
          </Link>
          <Link href="/admin/rules" className="btn btn-outline btn-sm">
            Rule versions
          </Link>
          <Link href="/admin/reports" className="btn btn-outline btn-sm">
            Usage reports
          </Link>
          <a className="btn btn-outline btn-sm" href={adminUrl} target="_blank" rel="noreferrer">
            Django Admin
          </a>
        </div>
      </Panel>
    </div>
  );
}

export function AccountSettings() {
  const { data, error } = useRemote("me");
  return (
    <Panel>
      <h2>Account</h2>
      {data ? (
        <>
          <p className="mt-3">{data.name}</p>
          <p>{data.email}</p>
          <p className="text-xs">{data.isStaff ? "Administrator" : "Borrower"}</p>
        </>
      ) : (
        <>
          <p className="mt-3">{error || "Loading profile…"}</p>
          <Link href="/login" className="btn btn-outline btn-sm mt-3">
            Sign in
          </Link>
        </>
      )}
      <div className="mt-4 border-t border-base-300 pt-4">
        <h2>Appearance</h2>
        <p>Botanical Light · Manrope · Geist Mono</p>
        <p className="text-xs mt-2">
          Navigation and animation preferences are available in the profile menu.
        </p>
      </div>
    </Panel>
  );
}
