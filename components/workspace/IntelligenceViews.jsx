"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowDown,
  Copy,
  HeartPulse,
  SlidersHorizontal,
  ShieldAlert,
  Scale,
  Route,
  BookOpen,
  FileText,
} from "lucide-react";
import { motion } from "motion/react";
import { useStudioMotion } from "../motion/StudioMotionPolicy.jsx";
import { notify } from "../ui/toast";
import { ContentSkeleton } from "../ui/ContentSkeleton";
import { api, currency, guestResult } from "./api";

const demo = {
  purpose: "Personal",
  product: "Personal loan",
  amount: 300000,
  tenure: 36,
  age: 28,
  employment: "Salaried",
  credit: "Unknown",
  income: 55000,
  emi: 6000,
  expenses: 22000,
  savings: 4,
  employmentYears: 3,
  bounced: false,
  highCost: false,
  shock: false,
};
const preset = { incomeDrop: 0, expenseRise: 0, extraExpense: 0, rateRise: 0, debtReduction: 0 };
const metrics = [
  ["Modeled safe amount", "safeAmount"],
  ["Safe EMI ceiling", "safeEmi"],
  ["Proposed EMI", "requestedEmi"],
  ["Modeled income", "normalizedIncome"],
];

function Panel({ children, ...props }) {
  return (
    <section className="bc-panel bi-panel" {...props}>
      {children}
    </section>
  );
}
function ErrorBox({ error }) {
  return error ? (
    <p className="bc-notice" role="alert">
      {error}
    </p>
  ) : null;
}
function sourcePayload(record) {
  return record.id ? { assessmentId: record.id } : { answers: record.answers };
}
function useSource() {
  const [record, setRecord] = useState(null),
    [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);
  useEffect(() => {
    let active = true;
    const guest = guestResult();
    api("assessments")
      .then((rows) => {
        if (active) {
          setRecords(rows);
          setRecord(rows[0] || guest);
        }
      })
      .catch(() => {
        if (active) setRecord(guest);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  return { record, setRecord, loading, records };
}
function SourceBar({ record, setRecord, loading, records = [] }) {
  if (loading) return <ContentSkeleton kind="list" label="Loading assessment source…" />;
  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2>Assessment source</h2>
          <p className="text-xs bc-muted mt-1">
            {loading
              ? "Checking saved assessments…"
              : record
                ? record.demo
                  ? "Fictional demonstration profile"
                  : record.id
                    ? "Saved assessment #" + record.id
                    : "Current guest assessment"
                : "Complete an assessment or load the fictional example."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {records.length > 0 && (
            <label className="bc-field">
              Select saved assessment
              <select
                className="select"
                value={record?.id || ""}
                onChange={(e) => {
                  const chosen = records.find((row) => String(row.id) === e.target.value);
                  if (chosen) setRecord(chosen);
                }}
              >
                <option value="" disabled>
                  Choose assessment
                </option>
                {records.map((row) => (
                  <option key={row.id} value={row.id}>
                    #{row.id} · {currency(row.answers.amount)} ·{" "}
                    {new Date(row.createdAt).toLocaleDateString("en-IN")}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            className="btn btn-outline btn-sm"
            disabled={loading}
            onClick={() => setRecord({ answers: demo, demo: true })}
          >
            Load demo profile
          </button>
          <Link href="/assessment" className="btn btn-primary btn-sm">
            New assessment
          </Link>
        </div>
      </div>
    </Panel>
  );
}
export function ReadinessCard({ readiness }) {
  const policy = useStudioMotion();
  if (!readiness) return null;
  return (
    <Panel data-testid="readiness-card">
      <h2>Financial readiness index</h2>
      <div className="bi-health">
        <div className="bi-ring">
          <svg
            viewBox="0 0 120 120"
            role="img"
            aria-label={"Readiness " + readiness.score + " out of 100"}
          >
            <circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="var(--muni-border)"
              strokeWidth="10"
            />
            <motion.circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="var(--muni-accent)"
              strokeWidth="10"
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
              initial={false}
              animate={{ strokeDasharray: (readiness.score / 100) * 301.6 + " 301.6" }}
              transition={{ duration: policy.duration(220) }}
            />
            <text
              x="60"
              y="59"
              textAnchor="middle"
              fontSize="28"
              fill="currentColor"
              fontWeight="600"
            >
              {readiness.score}
            </text>
            <text x="60" y="75" textAnchor="middle" fontSize="11" fill="currentColor">
              out of 100
            </text>
          </svg>
          <strong>{readiness.label}</strong>
          <small>Input coverage: {readiness.coverage}%</small>
        </div>
        <div className="bi-factors">
          {readiness.factors.map((f) => (
            <div key={f.label}>
              <div className="flex justify-between gap-2 text-sm">
                <span>{f.label}</span>
                <strong>{f.score === null ? "Unknown" : f.score + "/100"}</strong>
              </div>
              <progress
                className="progress progress-primary w-full"
                max="100"
                value={f.score ?? 0}
                aria-label={f.label}
              />
              <p className="text-xs bc-muted">
                {f.detail} Weight {f.weight}%.
              </p>
            </div>
          ))}
        </div>
      </div>
      <p className="text-xs bc-muted">{readiness.disclaimer}</p>
    </Panel>
  );
}
export function DecisionTrace({ result }) {
  if (!result?.explanation) return null;
  const e = result.explanation;
  const nodes = [
    [
      "Normalize income",
      currency(result.normalizedIncome),
      "Employment-specific income and committed co-income.",
    ],
    [
      "FOIR headroom",
      currency(e.foirHeadroom),
      "Configured debt-to-income threshold and obligations.",
    ],
    [
      "Cash-flow headroom",
      currency(e.cashFlowHeadroom),
      "Essential expenses, existing EMIs and safety reserve.",
    ],
    [
      "Safe ceiling",
      currency(result.safeEmi),
      "Lower headroom; limiting factor: " + e.limitingFactor,
    ],
    [
      "Risk & verdict",
      result.verdict,
      e.distressOverride ? "Distress override triggered." : result.reason,
    ],
  ];
  return (
    <Panel>
      <h2>How the decision was calculated</h2>
      <div className="bi-trace">
        {nodes.map(([label, value, detail], i) => (
          <div key={label}>
            <details open={i === 4}>
              <summary>
                <span className="bi-node-index">0{i + 1}</span>
                <span>{label}</span>
                <strong>{value}</strong>
              </summary>
              <p className="text-xs bc-muted mt-2">{detail}</p>
            </details>
            {i < nodes.length - 1 && <ArrowDown size={16} className="bi-trace-arrow" />}
          </div>
        ))}
      </div>
    </Panel>
  );
}
function CompareBars({ baseline, scenario }) {
  const policy = useStudioMotion();
  return (
    <Panel>
      <h2>Baseline versus scenario</h2>
      <div className="bi-comparison">
        {metrics.map(([label, key]) => {
          const max = Math.max(1, baseline[key], scenario[key]);
          return (
            <div key={key}>
              <strong className="text-sm">{label}</strong>
              {[
                ["Baseline", baseline[key]],
                ["Scenario", scenario[key]],
              ].map(([title, value], i) => (
                <div className="bi-bar-row" key={title}>
                  <span>{title}</span>
                  <div className="bi-bar">
                    <motion.span
                      initial={false}
                      animate={{ width: Math.max(0, (value / max) * 100) + "%" }}
                      transition={{ duration: policy.duration(220) }}
                      style={{ opacity: i ? 1 : 0.45 }}
                    />
                  </div>
                  <strong>{currency(value)}</strong>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <p className="text-xs bc-muted">
        Both scenarios use the same rule version. Capacity changes reflect modeled inputs, not an
        actual offer.
      </p>
    </Panel>
  );
}
function SliderField({ label, value, max, step = 1, suffix = "%", onChange }) {
  return (
    <label className="bi-slider">
      <span className="flex justify-between gap-2">
        <span>{label}</span>
        <strong>{suffix === "₹" ? currency(value) : value + suffix}</strong>
      </span>
      <input
        type="range"
        className="range range-primary range-sm w-full"
        min="0"
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
function useSimulation(record, scenario) {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!record) {
      setData(null);
      return;
    }
    let active = true;
    setBusy(true);
    setError("");
    const timer = setTimeout(() => {
      api("simulate", { method: "POST", data: { ...sourcePayload(record), scenario } })
        .then((value) => {
          if (active) setData(value);
        })
        .catch((e) => {
          if (active) {
            setError(e.message);
            setData(null);
          }
        })
        .finally(() => {
          if (active) setBusy(false);
        });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [record, scenario]);
  return { data, error, busy };
}
const emptyScenario = {};
function Simulation({ stress = false }) {
  const source = useSource();
  const [scenario, setScenario] = useState(preset);
  const [amount, setAmount] = useState(""),
    [tenure, setTenure] = useState(""),
    [rate, setRate] = useState("");
  const [request, setRequest] = useState(preset);
  useEffect(() => {
    const a = source.record?.answers;
    if (a) {
      setAmount(String(a.amount));
      setTenure(String(a.tenure));
      setRate("");
      setScenario(preset);
    }
  }, [source.record]);
  const valid =
    amount !== "" &&
    tenure !== "" &&
    Number(amount) > 0 &&
    Number(amount) <= 1e9 &&
    Number.isInteger(Number(tenure)) &&
    Number(tenure) >= 1 &&
    Number(tenure) <= 600 &&
    (rate === "" || (Number(rate) >= 0 && Number(rate) <= 100));
  useEffect(() => {
    if (valid)
      setRequest({
        ...scenario,
        amount: Number(amount),
        tenure: Number(tenure),
        ...(rate !== "" ? { rate: Number(rate) } : {}),
      });
  }, [valid, amount, tenure, rate, scenario]);
  const { data, error, busy } = useSimulation(source.record, request);
  const change = (key, value) => setScenario((old) => ({ ...old, [key]: value }));
  return (
    <div className="bi-stack">
      <SourceBar {...source} />
      {source.record && (
        <>
          <div className="bi-grid">
            <Panel>
              <h2>{stress ? "Stress scenarios" : "What-if controls"}</h2>
              <p className="text-xs bc-muted">
                Changes recalculate automatically; no assessment is saved.
              </p>
              {!stress && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ["Amount (₹)", amount, setAmount],
                    ["Tenure (months)", tenure, setTenure],
                    ["Annual rate override (%)", rate, setRate],
                  ].map(([label, value, set]) => (
                    <label className="bc-field" key={label}>
                      {label}
                      <input
                        type="number"
                        className="input w-full"
                        placeholder={label.includes("override") ? "Use modeled rate" : ""}
                        value={value}
                        onChange={(e) => set(e.target.value)}
                      />
                    </label>
                  ))}
                </div>
              )}
              {stress && (
                <div className="flex flex-wrap gap-2">
                  {[
                    ["Income −15%", { incomeDrop: 15 }],
                    ["Income −30%", { incomeDrop: 30 }],
                    ["Expenses +20%", { expenseRise: 20 }],
                    ["Rate +2pp", { rateRise: 2 }],
                    ["Combined shock", { incomeDrop: 30, expenseRise: 20, rateRise: 2 }],
                  ].map(([label, values]) => (
                    <button
                      key={label}
                      className="btn btn-outline btn-sm"
                      onClick={() => setScenario({ ...preset, ...values })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <SliderField
                label="Income reduction"
                value={scenario.incomeDrop}
                max={90}
                onChange={(v) => change("incomeDrop", v)}
              />
              <SliderField
                label="Expense increase"
                value={scenario.expenseRise}
                max={100}
                onChange={(v) => change("expenseRise", v)}
              />
              <SliderField
                label="Additional monthly expense"
                value={scenario.extraExpense}
                max={50000}
                step={500}
                suffix="₹"
                onChange={(v) => change("extraExpense", v)}
              />
              <SliderField
                label="Rate increase (percentage points)"
                value={scenario.rateRise}
                max={20}
                step={0.5}
                suffix=" pp"
                onChange={(v) => change("rateRise", v)}
              />
              {!stress && (
                <SliderField
                  label="Existing EMI reduction"
                  value={scenario.debtReduction}
                  max={50000}
                  step={500}
                  suffix="₹"
                  onChange={(v) => change("debtReduction", v)}
                />
              )}
              <button
                className="btn btn-outline btn-sm w-fit"
                onClick={() => {
                  setScenario(preset);
                  setAmount(String(source.record.answers.amount));
                  setTenure(String(source.record.answers.tenure));
                  setRate("");
                }}
              >
                Reset scenario
              </button>
              <ErrorBox error={!valid ? "Enter valid loan terms." : error} />
              <p role="status" className="text-xs bc-muted">
                {busy ? "Recalculating…" : data ? "Rule version " + data.ruleVersion : ""}
              </p>
            </Panel>
            {valid &&
              (data ? (
                <CompareBars baseline={data.baseline} scenario={data.scenario} />
              ) : busy ? (
                <ContentSkeleton kind="cards" label="Calculating scenario…" />
              ) : null)}
          </div>
          {valid && data && (
            <>
              <Panel>
                <h2>Scenario outcome</h2>
                <div className="bi-metric-grid">
                  {[
                    ["Verdict", data.scenario.verdict],
                    [
                      "Remaining cash after EMI",
                      currency(data.scenario.explanation.residualAfterEmi),
                    ],
                    ["Applied rate", data.scenario.assumedRate + "%"],
                    ["Safe EMI change", currency(data.scenario.safeEmi - data.baseline.safeEmi)],
                  ].map(([label, value]) => (
                    <div key={label} className="bc-notice">
                      <p className="text-xs">{label}</p>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
                <p className="text-xs bc-muted">{data.disclaimer}</p>
              </Panel>
              <DecisionTrace result={data.scenario} />
            </>
          )}
        </>
      )}
    </div>
  );
}
function HealthOrAdvice({ mode }) {
  const source = useSource();
  const { data, error, busy } = useSimulation(source.record, emptyScenario);
  const [checked, setChecked] = useState([]);
  useEffect(() => {
    setChecked([]);
  }, [source.record]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(data.questions.join("\n"));
      notify("Negotiation questions copied.");
    } catch {
      notify("Could not copy questions.", "error");
    }
  }
  return (
    <div className="bi-stack">
      <SourceBar {...source} />
      <ErrorBox error={error} />
      {busy && !data && (
        <ContentSkeleton kind={mode === "health" ? "cards" : "list"} label="Calculating…" />
      )}
      {data &&
        (mode === "health" ? (
          <>
            <ReadinessCard readiness={data.baseline.readiness} />
            <DecisionTrace result={data.baseline} />
          </>
        ) : mode === "negotiation" ? (
          <Panel>
            <div className="flex justify-between gap-2">
              <h2>Questions to ask your lender</h2>
              <button className="btn btn-outline btn-sm" onClick={copy}>
                <Copy size={14} /> Copy
              </button>
            </div>
            <p className="text-xs bc-muted">Based on the selected profile and modeled terms.</p>
            {data.questions.map((q) => (
              <label className="flex items-start gap-3 text-sm" key={q}>
                <input
                  className="checkbox checkbox-sm"
                  type="checkbox"
                  checked={checked.includes(q)}
                  onChange={(e) =>
                    setChecked((old) =>
                      e.target.checked ? [...old, q] : old.filter((x) => x !== q),
                    )
                  }
                />
                {q}
              </label>
            ))}
          </Panel>
        ) : (
          <>
            <Panel>
              <h2>Readiness milestones</h2>
              <p className="text-xs bc-muted">
                Illustrative planning checklist, not a prediction. Review changes using the what-if
                simulator.
              </p>
              {[
                [
                  "Next 30 days",
                  "Record essential expenses and all existing repayment obligations.",
                ],
                [
                  "Next 3 months",
                  data.answers.savings === undefined
                    ? "Establish how many months of essential expenses are covered by current savings."
                    : "Review current savings coverage of " +
                      data.answers.savings +
                      " months and set a reserve target.",
                ],
                [
                  "Next 6 months",
                  data.baseline.requestedEmi > data.baseline.safeEmi
                    ? "Model smaller loan amounts or lower existing debt; compare total costs."
                    : "Recheck affordability after any income or expense change.",
                ],
                [
                  "Next 12 months",
                  "Reassess borrowing needs and compare documented lender terms before making a decision.",
                ],
              ].map(([when, detail]) => (
                <label key={when} className="bi-milestone">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm"
                    checked={checked.includes(when)}
                    onChange={(e) =>
                      setChecked((old) =>
                        e.target.checked ? [...old, when] : old.filter((x) => x !== when),
                      )
                    }
                  />
                  <span>
                    <strong>{when}</strong>
                    <span className="block text-sm bc-muted">{detail}</span>
                  </span>
                </label>
              ))}
              <Link className="btn btn-primary btn-sm w-fit" href="/simulator">
                Open what-if simulator <ArrowRight size={14} />
              </Link>
              <p className="text-xs bc-muted">Checklist resets when the page is closed.</p>
            </Panel>
            <ReadinessCard readiness={data.baseline.readiness} />
          </>
        ))}
    </div>
  );
}
function MultiOffers() {
  const source = useSource();
  const [amount, setAmount] = useState("300000"),
    [tenure, setTenure] = useState("36");
  const [offers, setOffers] = useState([
    { name: "Offer A", rate: "12", fee: "3000" },
    { name: "Offer B", rate: "14", fee: "0" },
  ]);
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [ai, setAi] = useState(null),
    [aiBusy, setAiBusy] = useState(false),
    [consent, setConsent] = useState(false),
    [fictional, setFictional] = useState(false);
  const locked = busy || aiBusy;
  const [imported, setImported] = useState(null);
  const [savedId, setSavedId] = useState(null),
    [history, setHistory] = useState([]),
    [historyError, setHistoryError] = useState("");
  const [restoring, setRestoring] = useState(true);
  function refreshHistory() {
    api("comparisons")
      .then(setHistory)
      .catch((e) => setHistoryError(e.message));
  }
  useEffect(() => {
    refreshHistory();
    const id = new URLSearchParams(window.location.search).get("comparison");
    if (!id) {
      setRestoring(false);
      return;
    }
    api("comparisons/" + encodeURIComponent(id))
      .then((row) => {
        setSavedId(row.id);
        setData(row.result);
        setAi(row.ai?.status ? row.ai : null);
        setAmount(String(row.inputs.amount));
        setTenure(String(row.inputs.tenure));
        setOffers(
          row.inputs.offers.map((o) => ({ ...o, rate: String(o.rate), fee: String(o.fee) })),
        );
      })
      .catch((e) => setError(e.message))
      .finally(() => setRestoring(false));
  }, []);
  function clear() {
    setData(null);
    setSavedId(null);
    if (
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("comparison")
    )
      window.history.replaceState(null, "", "/multi-offers");
    setAi(null);
    setError("");
    setConsent(false);
  }
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).has("comparison")) return;
      const raw = sessionStorage.getItem("bc-verified-offers");
      if (!raw) return;
      sessionStorage.removeItem("bc-verified-offers");
      const incoming = JSON.parse(raw);
      if (
        !Array.isArray(incoming.offers) ||
        incoming.offers.length < 1 ||
        incoming.offers.length > 5
      )
        return;
      setImported(incoming);
      setAmount(String(incoming.amount));
      setTenure(String(incoming.tenure));
      setOffers(
        incoming.offers.length === 1
          ? [...incoming.offers, { name: "Offer 2", rate: "", fee: "" }]
          : incoming.offers,
      );
      setFictional(false);
      clear();
    } catch {}
  }, []);
  useEffect(() => {
    if (source.record && !savedId && !restoring) {
      setAmount(String(imported?.amount ?? source.record.answers.amount));
      setTenure(String(imported?.tenure ?? source.record.answers.tenure));
      clear();
    }
  }, [source.record, imported, restoring]);
  async function importLibrary() {
    setBusy(true);
    try {
      const rows = await api("documents");
      const verified = rows.filter((d) => d.verified && d.status === "ready");
      if (verified.length < 2) {
        notify("Review at least two documents in the document library first.", "error");
        return;
      }
      const first = verified[0].terms;
      if (
        !verified.every(
          (d) =>
            Number(d.terms.amount) === Number(first.amount) &&
            Number(d.terms.tenure) === Number(first.tenure),
        )
      ) {
        notify("Reviewed offers must share the same principal and tenure.", "error");
        return;
      }
      const incoming = {
        amount: first.amount,
        tenure: first.tenure,
        offers: verified.map((d) => ({ name: d.terms.name, rate: d.terms.rate, fee: d.terms.fee })),
        documentIds: verified.map((d) => d.id),
      };
      clear();
      setImported(incoming);
      setOffers(incoming.offers);
      setAmount(String(incoming.amount));
      setTenure(String(incoming.tenure));
      setFictional(false);
      notify("Saved documents imported.");
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  }
  function edit(i, key, value) {
    setOffers((old) => old.map((o, j) => (i === j ? { ...o, [key]: value } : o)));
    clear();
  }
  function payload() {
    return {
      ...sourcePayload(source.record),
      amount,
      tenure,
      offers,
      documentIds: imported?.documentIds || [],
    };
  }
  async function runComparison(e) {
    e.preventDefault();
    if (!source.record) {
      notify("Select a borrower assessment or demo profile first.", "error");
      return;
    }
    setBusy(true);
    clear();
    try {
      const row = await api("comparisons", { method: "POST", data: payload() });
      setData(row.result);
      setSavedId(row.id);
      window.history.replaceState(null, "", "/multi-offers?comparison=" + row.id);
      refreshHistory();
      notify("Offer comparison calculated and saved.");
    } catch (e) {
      setError(e.message);
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  }
  function loadFive() {
    setImported(null);
    source.setRecord({ answers: demo, demo: true });
    setAmount("450000");
    setTenure("36");
    // Profile and shared terms are identical; these names are fictional.
    setOffers([
      { name: "Demo lender A", rate: "11.5", fee: "6000" },
      { name: "Demo lender B", rate: "12", fee: "0" },
      { name: "Demo lender C", rate: "13.5", fee: "3000" },
      { name: "Demo lender D", rate: "15.5", fee: "4500" },
      { name: "Demo lender E", rate: "18", fee: "8000" },
    ]);
    setFictional(true);
    clear();
  }
  // Use a consistent fictional borrower, amount and tenure across every quote.
  function demoFive() {
    loadFive();
    source.setRecord({ answers: { ...demo, amount: 450000, tenure: 36 }, demo: true });
  }
  async function explain() {
    setAiBusy(true);
    setAi(null);
    try {
      if (!savedId) return;
      setAi(
        await api("comparisons/" + savedId + "/explain", {
          method: "POST",
          data: { consent: true },
        }),
      );
    } catch (e) {
      setAi({
        status: "error",
        text:
          e.status === 401 || e.status === 403
            ? "Sign in to use Grok. The calculated analysis remains available."
            : e.message,
      });
    } finally {
      setAiBusy(false);
    }
  }
  if (restoring) return <ContentSkeleton kind="cards" label="Loading comparison…" />;
  const best = data?.offers.find((o) => o.offerId === data.bestOfferId);
  return (
    <div className="bi-stack">
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2>Loan offer comparison</h2>
            <p className="text-sm bc-muted">
              One borrower. Comparable loan terms. A clear decision.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/documents" className="btn btn-outline">
              Upload PDFs
            </Link>
            <button
              type="button"
              className="btn btn-outline"
              disabled={locked || source.loading}
              onClick={importLibrary}
            >
              Import reviewed PDFs
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={locked || source.loading}
              onClick={demoFive}
            >
              Load 5 demo offers
            </button>
          </div>
        </div>
        {savedId && (
          <div className="bc-notice flex flex-wrap items-center justify-between gap-2">
            <span>
              Saved comparison #{savedId}. This is a historical snapshot; the original rule version
              and financial results are preserved.
            </span>
            <button className="btn btn-outline btn-sm" disabled={locked} onClick={clear}>
              Start new comparison
            </button>
          </div>
        )}
        {imported && (
          <p className="bc-notice">
            Verified document terms imported. Select your assessment or load a demo profile before
            comparing.{" "}
            <Link className="link" href="/documents">
              Review more documents
            </Link>
          </p>
        )}
        {fictional && (
          <p className="bc-notice">Fictional demonstration offers — not real lender quotes.</p>
        )}
      </Panel>
      <Panel>
        <div className="flex flex-wrap justify-between gap-2">
          <h2>Saved comparisons</h2>
          <Link href="/saved-offers" className="btn btn-outline btn-sm">
            View saved records
          </Link>
        </div>
        {historyError && <p role="alert">{historyError}</p>}
        {history.slice(0, 3).map((row) => (
          <a
            key={row.id}
            href={"/multi-offers?comparison=" + row.id}
            className="bc-notice flex justify-between gap-2"
          >
            <span>
              Comparison #{row.id} · {row.result.offers.length} lenders
            </span>
            <strong>{currency(row.result.amount)}</strong>
          </a>
        ))}
      </Panel>
      {!savedId && (
        <fieldset disabled={locked} className="bi-stack">
          <SourceBar
            {...source}
            setRecord={(record) => {
              clear();
              source.setRecord(record);
            }}
          />
        </fieldset>
      )}
      {!savedId && !source.loading && (
        <Panel>
          <h2>Enter lender quotes</h2>
          {!source.record && (
            <p className="bc-notice">
              Select a saved assessment or load the fictional demo profile above before calculating
              affordability.
            </p>
          )}
          <p className="text-xs bc-muted">
            Use the same principal and tenure for all offers. Enter annual fixed interest and all
            known upfront fees.
          </p>
          <form className="bi-stack" onSubmit={runComparison}>
            <fieldset disabled={locked} className="bi-stack">
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="bc-field">
                  Principal (₹)
                  <input
                    className="input w-full"
                    type="number"
                    required
                    min="1"
                    max="1000000000"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      clear();
                    }}
                  />
                </label>
                <label className="bc-field">
                  Tenure (months)
                  <input
                    className="input w-full"
                    type="number"
                    required
                    min="1"
                    max="600"
                    value={tenure}
                    onChange={(e) => {
                      setTenure(e.target.value);
                      clear();
                    }}
                  />
                </label>
              </div>
              {offers.map((o, i) => (
                <div className="bi-offer-row" key={i}>
                  {[
                    ["name", "Lender name"],
                    ["rate", "Annual rate (%)"],
                    ["fee", "Upfront fee (₹)"],
                  ].map(([key, label]) => (
                    <label className="bc-field" key={key}>
                      {label}
                      <input
                        className="input w-full"
                        required
                        type={key === "name" ? "text" : "number"}
                        min="0"
                        max={
                          key === "rate" ? 100 : key === "fee" ? Number(amount) - 0.01 : undefined
                        }
                        maxLength={key === "name" ? 80 : undefined}
                        step="any"
                        value={o[key]}
                        onChange={(e) => edit(i, key, e.target.value)}
                      />
                    </label>
                  ))}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={offers.length <= 2}
                    onClick={() => {
                      setOffers((old) => old.filter((_, j) => j !== i));
                      clear();
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={offers.length >= 5}
                  onClick={() => {
                    setOffers((old) => [
                      ...old,
                      { name: "Offer " + (old.length + 1), rate: "12", fee: "0" },
                    ]);
                    clear();
                  }}
                >
                  Add lender
                </button>
                <button className="btn btn-primary btn-sm" disabled={locked || !source.record}>
                  {busy ? "Comparing…" : "Compare lenders"}
                </button>
                {fictional && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setFictional(false);
                      setOffers([
                        { name: "Offer A", rate: "", fee: "" },
                        { name: "Offer B", rate: "", fee: "" },
                      ]);
                      clear();
                    }}
                  >
                    Clear fictional quotes
                  </button>
                )}
              </div>
            </fieldset>
            <ErrorBox error={error} />
          </form>
        </Panel>
      )}
      {data && (
        <Panel data-testid="multi-offer-result">
          <h2>Comparison verdict</h2>
          <div className="bi-offer-hero">
            <div>
              <p className="text-xs bc-muted">
                {best
                  ? "Lowest modeled cost among affordable offers"
                  : "No offer fits the modeled safety limit"}
              </p>
              <h2>{best ? best.name : "No suitable offer"}</h2>
              <p className="text-sm">
                {best
                  ? "Review written loan terms before accepting."
                  : data.distress
                    ? "Distress override triggered. Consider repayment assistance, not additional borrowing."
                    : "Consider a smaller principal or alternative terms before borrowing."}
              </p>
            </div>
            <div>
              <p className="text-xs bc-muted">Safe EMI ceiling</p>
              <strong>{currency(data.safeEmi)}</strong>
            </div>
            {best && (
              <div>
                <p className="text-xs bc-muted">Monthly EMI</p>
                <strong>{currency(best.emi)}</strong>
              </div>
            )}
          </div>
          <h2>Cost comparison</h2>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  {[
                    "Rank / Lender",
                    "Rate",
                    "Modeled APR",
                    "EMI",
                    "Interest",
                    "Fee",
                    "Total",
                    "EMI fit",
                  ].map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.offers.map((o, i) => (
                  <tr
                    key={o.offerId ?? i}
                    className={o.offerId === data.bestOfferId ? "bi-best-row" : ""}
                  >
                    <td>
                      <strong>
                        {o.rank ?? i + 1}. {o.name}
                      </strong>
                      {o.offerId === data.bestOfferId && (
                        <small className="block">Best modeled fit</small>
                      )}
                    </td>
                    <td>{o.rate}%</td>
                    <td>{o.apr}%</td>
                    <td>{currency(o.emi)}</td>
                    <td>{currency(o.interest)}</td>
                    <td>{currency(o.fee)}</td>
                    <td>{currency(o.total)}</td>
                    <td>
                      {o.fitsSafeEmi ? "Within ceiling" : "Outside ceiling or distress flagged"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs bc-muted">{data.disclaimer}</p>
          <div className="bi-stack">
            <h2>Negotiation desk</h2>
            <p className="text-xs bc-muted">
              Ask each lender to match the lower modeled rate and lowest entered fee. Targets are
              hypothetical; lender acceptance is not predicted.
            </p>
            <div className="bi-negotiation-grid">
              {data.offers
                .filter((o) => o.negotiation)
                .map((o) => (
                  <article key={o.offerId} className="bi-negotiation-card">
                    <div className="flex justify-between gap-2">
                      <strong>{o.name}</strong>
                      <span className="text-xs bc-muted">Offer #{o.offerId}</span>
                    </div>
                    <div className="bi-negotiation-metrics">
                      <div>
                        <small>Rate to request</small>
                        <strong>{o.negotiation.targetRate}%</strong>
                        <small>Reduce by {o.negotiation.rateReduction} percentage points</small>
                      </div>
                      <div>
                        <small>Fee to request</small>
                        <strong>{currency(o.negotiation.targetFee)}</strong>
                        <small>Ask for {currency(o.negotiation.feeReduction)} reduction</small>
                      </div>
                      <div>
                        <small>Potential total savings</small>
                        <strong>{currency(o.negotiation.potentialSavings)}</strong>
                        <small>Target EMI {currency(o.negotiation.targetEmi)}</small>
                      </div>
                    </div>
                    <p className="text-xs bc-muted">
                      {o.negotiation.fits
                        ? "Target EMI fits modeled ceiling."
                        : "Target still fails affordability or distress check."}
                    </p>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            "Could you offer " +
                              o.negotiation.targetRate +
                              "% annual fixed interest and " +
                              currency(o.negotiation.targetFee) +
                              " in upfront fees on the same amount and tenure? Please provide the written APR, total repayment and all charges.",
                          );
                          notify("Negotiation request copied.");
                        } catch {
                          notify("Clipboard unavailable.", "error");
                        }
                      }}
                    >
                      Copy negotiation request
                    </button>
                  </article>
                ))}
            </div>
          </div>
          <div className="bi-offer-ai">
            <h2>Grok analysis</h2>
            <p className="text-xs bc-muted">
              Optional AI explanation. Only calculated numeric comparison metrics and anonymous
              offer IDs are sent to xAI, never names or raw borrower details. Sign-in required; API
              charges may apply.
            </p>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                checked={consent}
                disabled={locked}
                onChange={(e) => setConsent(e.target.checked)}
              />
              I agree to send these comparison metrics to Grok.
            </label>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!consent || locked || !savedId}
              onClick={explain}
            >
              {aiBusy ? "Analyzing…" : "Explain with Grok"}
            </button>
            {ai && (
              <p className="bc-notice whitespace-pre-wrap" role="status">
                {ai.status === "ok"
                  ? ai.text
                  : ai.status === "not_configured"
                    ? "Grok API key is not configured. The rule-based comparison is available."
                    : ai.text || "Grok is unavailable. Use the calculated comparison above."}
              </p>
            )}
          </div>
          <p className="text-xs bc-muted">
            This comparison is saved to your account.{" "}
            <Link className="link" href="/offers">
              Save an individual comparison
            </Link>
            .
          </p>
        </Panel>
      )}
    </div>
  );
}
const glossary = [
  ["EMI", "Equated monthly installment: a recurring principal and interest payment."],
  ["FOIR", "Fixed obligation to income ratio: monthly debt commitments relative to income."],
  ["APR", "Annual percentage rate: annualized borrowing cost including modeled fees."],
  ["LTV", "Loan-to-value ratio: loan amount relative to collateral value."],
  ["Amortization", "Schedule of principal and interest over a repayment period."],
  ["Prepayment", "Extra payment before the scheduled maturity; fees may apply."],
  ["Processing fee", "Upfront charge; can reduce net proceeds or increase total cost."],
  ["Floating rate", "Interest rate that may change over time under contract terms."],
];
function Glossary() {
  const [query, setQuery] = useState("");
  return (
    <Panel>
      <h2>Financial glossary</h2>
      <input
        className="input w-full"
        type="search"
        aria-label="Search financial terms"
        placeholder="Search terms…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {glossary
        .filter((x) => x.join(" ").toLowerCase().includes(query.toLowerCase()))
        .map(([term, definition]) => (
          <details key={term} className="bc-notice">
            <summary>{term}</summary>
            <p className="text-sm mt-2">{definition}</p>
          </details>
        ))}
    </Panel>
  );
}
export function IntelligenceView({ route }) {
  if (route === "simulator" || route === "stress")
    return <Simulation stress={route === "stress"} />;
  if (route === "multi-offers") return <MultiOffers />;
  if (route === "glossary") return <Glossary />;
  return <HealthOrAdvice mode={route} />;
}
export function DashboardIntelligence({ record }) {
  const tools = [
    ["Financial health", "/health", HeartPulse],
    ["What-if simulator", "/simulator", SlidersHorizontal],
    ["Stress simulator", "/stress", ShieldAlert],
    ["Negotiation assistant", "/negotiation", Scale],
    ["Readiness roadmap", "/roadmap", Route],
  ];
  return (
    <div className="bi-stack">
      {record?.result?.readiness && <ReadinessCard readiness={record.result.readiness} />}
      {record?.result && record?.answers && <CashFlow record={record} />}
      <Panel>
        <h2>Financial intelligence tools</h2>
        <div className="bi-tool-grid">
          {tools.map(([label, href, Icon]) => (
            <Link className="btn btn-outline justify-start" key={href} href={href}>
              <Icon size={17} />
              {label}
              <ArrowRight size={14} className="ml-auto" />
            </Link>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function CashFlow({ record }) {
  const r = record.result,
    a = record.answers;
  const rows = [
    ["Monthly income", r.normalizedIncome],
    ["Essential expenses", a.expenses],
    ["Existing EMIs", a.emi],
    ["Proposed EMI", r.requestedEmi],
    ["Remaining cash", r.normalizedIncome - a.expenses - a.emi - r.requestedEmi],
  ];
  const max = Math.max(1, ...rows.map(([, value]) => Math.abs(value)));
  const policy = useStudioMotion();
  return (
    <Panel>
      <h2>Monthly cash flow</h2>
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="bi-bar-row"
          style={{ gridTemplateColumns: "minmax(100px,150px) minmax(0,1fr) minmax(70px,auto)" }}
        >
          <span>{label}</span>
          <div className="bi-bar">
            <motion.span
              initial={false}
              animate={{ width: (Math.abs(value) / max) * 100 + "%" }}
              transition={{ duration: policy.duration(220) }}
              style={{ background: value < 0 ? "var(--color-error)" : "var(--muni-accent)" }}
            />
          </div>
          <strong>{currency(value)}</strong>
        </div>
      ))}
      <p className="text-xs bc-muted">
        From the displayed assessment. Negative remaining cash indicates a modeled shortfall.
      </p>
    </Panel>
  );
}
