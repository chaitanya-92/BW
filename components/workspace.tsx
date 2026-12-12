"use client";
import { notify } from "./ui/toast";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, storeGuestResult, clearGuestResult } from "./workspace/api";
import {
  AccountForm,
  ResultView,
  HistoryView,
  PersonasView,
  AdminView,
  AccountSettings,
} from "./workspace/ConnectedViews";
import type { ComponentType } from "react";
import SharedSelect from "./ui/SelectControl";

const WorkspaceSelect = SharedSelect as unknown as ComponentType<{
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}>;
import BorrowerDashboard from "./dashboard/BorrowerDashboard";
import OfferView from "./workspace/OfferView";
import { IntelligenceView } from "./workspace/IntelligenceViews";
import DocumentAnalyzer from "./workspace/DocumentAnalyzer";
import { ReportLibrary, PersonaManager } from "./workspace/RecordsViews";
import {
  SavedOffers,
  QuestionManager,
  AdvancedCalculator,
  SettingsPanel,
} from "./workspace/ExtendedViews";
import {
  ArrowRight,
  ClipboardList,
  Calculator,
  Scale,
  History,
  Users,
  BookOpen,
  Settings,
  FileBarChart,
} from "lucide-react";
const descriptions: Record<string, [string, string]> = {
  reports: ["My reports", "Download PDF reports from saved assessments."],
  documents: ["Loan document analyzer", "Review and manage your private saved loan documents."],
  health: ["Financial health", "Explore the explainable readiness index."],
  simulator: ["What-if simulator", "Explore changes to your modeled borrowing capacity."],
  stress: ["Stress simulator", "Explore income, expense and interest rate shocks."],
  "multi-offers": ["Compare lenders", "Compare equivalent loan offers."],
  negotiation: ["Negotiation assistant", "Prepare questions for your lender."],
  roadmap: ["Readiness roadmap", "Plan and review your borrowing readiness."],
  glossary: ["Financial glossary", "Understand borrowing terminology."],
  dashboard: ["Overview", "Explore your borrower workspace."],
  assessment: ["New assessment", "Answer the questions to prepare a borrower profile."],
  results: ["Assessment results", "Review the output of your assessment."],
  calculator: ["Loan calculator", "Explore monthly repayment estimates."],
  "saved-offers": ["Saved offers", "Review and compare previous lender offers."],
  offers: ["Offer comparison", "Enter a lender's proposed terms."],
  history: ["Assessment history", "Review your saved assessments."],
  personas: ["Demo personas", "Explore repeatable borrower scenarios."],
  settings: ["Settings", "Manage your account and appearance."],
  login: ["Sign in", "Save and revisit assessments."],
  register: ["Create an account", "Register to manage your assessments."],
  admin: ["Administration", "Preview the administrator workspace."],
  "admin/questions": ["Question management", "Maintain the adaptive questionnaire."],
  "admin/rules": ["Rule sets", "Manage configured decision rules."],
  "admin/personas": ["Demo management", "Maintain demo borrower scenarios."],
  "admin/reports": ["Usage reports", "View anonymized aggregate statistics."],
};
const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
function Panel({ children }: { children: React.ReactNode }) {
  return <section className="bc-panel">{children}</section>;
}
function Notice({ children }: { children: React.ReactNode }) {
  return <div className="bc-notice">{children}</div>;
}
function Calc({ offer = false }: { offer?: boolean }) {
  const [amount, setAmount] = useState("300000"),
    [rate, setRate] = useState("12"),
    [term, setTerm] = useState("36"),
    [fee, setFee] = useState("0");
  const p = Number(amount),
    r = Number(rate) / 1200,
    n = Number(term),
    f = Number(fee),
    valid =
      [amount, rate, term, fee].every((v) => v.trim() !== "") &&
      p > 0 &&
      r >= 0 &&
      Number.isInteger(n) &&
      n > 0 &&
      f >= 0 &&
      f <= p &&
      [p, r, n, f].every(Number.isFinite);
  const emi = valid ? (r === 0 ? p / n : (p * r) / (1 - Math.pow(1 + r, -n))) : 0;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel>
        <h2>{offer ? "Lender offer" : "Loan details"}</h2>
        <div className="grid gap-4 mt-4">
          {[
            { label: "Amount (₹)", v: amount, set: setAmount },
            { label: "Annual rate (%)", v: rate, set: setRate },
            { label: "Tenure (months)", v: term, set: setTerm },
            { label: "Processing fee (₹)", v: fee, set: setFee },
          ].map((x) => (
            <label className="bc-field" key={x.label}>
              {x.label}
              <input
                className="input"
                type="number"
                min="0"
                step="any"
                value={x.v}
                onChange={(e) => x.set(e.target.value)}
              />
            </label>
          ))}
        </div>
      </Panel>
      <Panel>
        <h2>Repayment estimate</h2>
        {!valid ? (
          <Notice>Enter valid amounts, rates, fees and a positive whole-month tenure.</Notice>
        ) : (
          <div className="space-y-4 mt-4">
            <p className="text-xs">Monthly EMI</p>
            <div className="text-3xl font-semibold text-primary">{money(emi)}</div>
            <div className="flex justify-between border-t border-base-300 pt-3">
              <span>Total interest</span>
              <strong>{money(emi * n - p)}</strong>
            </div>
            <div className="flex justify-between border-t border-base-300 pt-3">
              <span>Payment including fee</span>
              <strong>{money(emi * n + f)}</strong>
            </div>
          </div>
        )}
        <div className="mt-4">
          <Notice>
            Local repayment estimate; compare actual lender terms with your assessment rate band.
          </Notice>
        </div>
      </Panel>
    </div>
  );
}
type Field = {
  key: string;
  label: string;
  kind?: string;
  options?: string[];
  help: string;
  optional?: boolean;
};
const loanFields: Field[] = [
  {
    key: "purpose",
    label: "Loan purpose",
    options: [
      "Personal",
      "Education",
      "Medical",
      "Business",
      "Home renovation",
      "Debt consolidation",
    ],
    help: "Helps identify the purpose of borrowing.",
  },
  {
    key: "product",
    label: "Loan product",
    options: ["Personal loan", "Loan against property", "Gold loan", "Business loan"],
    help: "Different loan products have different indicative terms.",
  },
  {
    key: "amount",
    label: "Requested amount (₹)",
    kind: "number",
    help: "The amount you intend to borrow.",
  },
  { key: "tenure", label: "Tenure (months)", kind: "number", help: "Repayment duration." },
];
const profileFields: Field[] = [
  { key: "age", label: "Age", kind: "number", help: "Helps establish the borrower profile." },
  {
    key: "employment",
    label: "Employment type",
    options: ["Salaried", "Self-employed", "Gig / informal"],
    help: "Determines relevant income questions.",
  },
  {
    key: "credit",
    label: "Credit score",
    options: ["Unknown", "Below 650", "650–749", "750+"],
    help: "Unknown is not treated as a poor score.",
  },
];
const basicIncome: Field[] = [
  {
    key: "income",
    label: "Monthly income (₹)",
    kind: "number",
    help: "Used to estimate repayment headroom.",
  },
  {
    key: "emi",
    label: "Existing monthly EMIs (₹)",
    kind: "number",
    help: "Existing loan obligations.",
  },
  {
    key: "expenses",
    label: "Essential household expenses (₹)",
    kind: "number",
    help: "Used to estimate residual cash flow.",
  },
];
const branches: Record<string, Field[]> = {
  Salaried: [
    {
      key: "employmentYears",
      label: "Years with employer",
      kind: "number",
      help: "Employment stability.",
    },
  ],
  "Self-employed": [
    {
      key: "itr",
      label: "Monthly documented income (₹)",
      kind: "number",
      help: "Verifiable income.",
    },
    {
      key: "businessYears",
      label: "Years in business",
      kind: "number",
      help: "Business stability.",
    },
  ],
  "Gig / informal": [
    {
      key: "incomeMin",
      label: "Minimum monthly income (₹)",
      kind: "number",
      help: "Lowest typical income.",
    },
    {
      key: "incomeMax",
      label: "Maximum monthly income (₹)",
      kind: "number",
      help: "Highest typical income.",
    },
    {
      key: "sources",
      label: "Number of income sources",
      kind: "number",
      help: "Income stability.",
    },
  ],
};
const extraFields: Field[] = [
  {
    key: "savings",
    label: "Emergency savings (months)",
    kind: "number",
    optional: true,
    help: "Adjusts the safe ceiling.",
  },
  {
    key: "upcoming",
    label: "Upcoming large expenses (₹)",
    kind: "number",
    optional: true,
    help: "Annual expense buffer.",
  },
  {
    key: "collateral",
    label: "Unencumbered collateral value (₹)",
    kind: "number",
    optional: true,
    help: "Enter zero if none; secured loans put assets at risk.",
  },
  {
    key: "coBorrower",
    label: "Committed co-borrower?",
    options: ["true", "false"],
    optional: true,
    help: "Only explicitly committed income is included.",
  },
  {
    key: "coIncome",
    label: "Co-borrower monthly income (₹)",
    kind: "number",
    optional: true,
    help: "Used only when co-borrower is committed.",
  },
  {
    key: "bounced",
    label: "Recent bounced payment?",
    options: ["true", "false"],
    optional: true,
    help: "Recent payment distress.",
  },
  {
    key: "highCost",
    label: "Existing debt above 24% APR?",
    options: ["true", "false"],
    optional: true,
    help: "High-cost debt signal.",
  },
  {
    key: "shock",
    label: "Recent income-negative shock?",
    options: ["true", "false"],
    optional: true,
    help: "Job loss or household income reduction.",
  },
  {
    key: "productivity",
    label: "Expected productive loan return (₹)",
    kind: "number",
    optional: true,
    help: "Optional productive-use signal.",
  },
];
// Only products supported by the current decision engine are offered here.
const purposeProducts: Record<string, string[]> = {
  Personal: ["Personal loan", "Loan against property", "Gold loan"],
  Education: ["Personal loan", "Loan against property", "Gold loan"],
  Medical: ["Personal loan", "Loan against property", "Gold loan"],
  Business: ["Business loan", "Loan against property", "Gold loan"],
  "Home renovation": ["Personal loan", "Loan against property", "Gold loan"],
  "Debt consolidation": ["Personal loan", "Loan against property", "Gold loan"],
};
const limits: Record<string, [number, number, boolean?]> = {
  amount: [1, 1e9],
  tenure: [1, 600, true],
  age: [18, 100, true],
  income: [1, 1e9],
  employmentYears: [0, 80],
  businessYears: [0, 80],
  sources: [1, 100, true],
  savings: [0, 120],
  cardUtilization: [0, 100],
  dependents: [0, 50, true],
  offerRate: [0, 100],
  offerAmount: [1, 1e9],
  offerTenure: [1, 600, true],
};
function Assessment() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(0),
    [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("bc-persona-input");
      if (raw) {
        setValues(
          Object.fromEntries(
            Object.entries(JSON.parse(raw)).map(([k, v]) => [
              k,
              k === "credit" && v === "Above 750" ? "750+" : String(v),
            ]),
          ),
        );
        sessionStorage.removeItem("bc-persona-input");
      }
    } catch {}
  }, []);
  async function generate() {
    setBusy(true);
    setError("");
    try {
      const allowed = new Set(sections.flat().map((f) => f.key));
      const payload = Object.fromEntries(
        Object.entries(values).filter(([k, v]) => allowed.has(k) && v !== ""),
      );
      const record = await api("assessments", { method: "POST", data: payload });
      notify(record.id ? "Assessment calculated and saved." : "Assessment calculated.");
      if (!record.id) storeGuestResult(record);
      else clearGuestResult();
      router.push(record.id ? "/results?id=" + record.id : "/results");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Assessment failed.";
      notify(message, "error");
      setError(message);
    } finally {
      setBusy(false);
    }
  }
  const [definitions, setDefinitions] = useState<
    (Field & { branch: string; section: number })[] | null
  >(null);
  useEffect(() => {
    let live = true;
    api("questions")
      .then((rows) => {
        if (live && Array.isArray(rows) && rows.length) setDefinitions(rows);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const rawSections = definitions
    ? [0, 1, 2]
        .map((section) =>
          definitions.filter(
            (f) => f.section === section && (!f.branch || f.branch === values.employment),
          ),
        )
        .concat([[]])
    : [
        loanFields,
        profileFields,
        [...basicIncome, ...(branches[values.employment] || []), ...extraFields],
        [],
      ];
  const sections = rawSections.map((section) =>
    section
      .filter((f) => f.key !== "coIncome" || values.coBorrower === "true")
      .map((f) => {
        if (f.key === "product")
          return {
            ...f,
            options: (purposeProducts[values.purpose] || []).filter((p) => f.options?.includes(p)),
            help:
              values.purpose === "Education"
                ? "Dedicated education loans are not modeled. These are general borrowing alternatives, subject to lender conditions."
                : "Select a supported product for your chosen purpose.",
          };
        if (f.key === "coIncome") return { ...f, optional: false };
        return f;
      }),
  );
  const titles = ["Loan details", "About you", "Income and obligations", "Review answers"];
  const fields = sections[step];
  function change(key: string, value: string) {
    setError("");
    setValues((old) => {
      const next = { ...old, [key]: value };
      if (key === "purpose" && !purposeProducts[value]?.includes(old.product)) delete next.product;
      if (key === "employment" && old.employment !== value) {
        for (const k of [
          "employmentYears",
          "itr",
          "businessYears",
          "incomeMin",
          "incomeMax",
          "sources",
          "recentGigBounce",
          "incomeStability",
        ])
          delete next[k];
      }
      if (key === "coBorrower" && value !== "true") delete next.coIncome;
      return next;
    });
  }
  function fieldError(f: Field) {
    const value = values[f.key];
    if (value === undefined || value === "") return f.optional ? "" : "Required";
    if (f.options) return f.options.includes(value) ? "" : "Choose an available option";
    if (f.kind !== "number") return "";
    const [min, max, whole] = limits[f.key] || [0, 1e9, false];
    const n = Number(value);
    if (!Number.isFinite(n) || n < min || n > max || (whole && !Number.isInteger(n)))
      return (
        "Enter " + (whole ? "a whole number" : "a value") + " from " + min + " to " + max + "."
      );
    if (f.key === "coIncome" && n <= 0) return "Enter committed income above zero.";
    if (f.key === "incomeMax" && (n <= 0 || n < Number(values.incomeMin)))
      return "Maximum income must be positive and at least the minimum.";
    return "";
  }
  const valid = fields.every((f) => !fieldError(f));
  const complete = sections.flat().every((f) => !fieldError(f));
  return (
    <div className="bc-assessment-layout">
      <aside className="bc-panel bc-assessment-steps" aria-label="Assessment steps">
        <h2>Assessment journey</h2>
        {titles.map((title, i) => (
          <button
            key={title}
            type="button"
            className={"bc-step-item" + (step === i ? " current" : "")}
            aria-current={step === i ? "step" : undefined}
            disabled={busy || i > step}
            onClick={() => setStep(i)}
          >
            <span>{i < step ? "✓" : String(i + 1).padStart(2, "0")}</span>
            <strong>{title}</strong>
          </button>
        ))}
        <p className="text-xs bc-muted">Your results are saved after the final review.</p>
        <Link href="/personas" className="btn btn-outline btn-sm">
          Explore demo profiles
        </Link>
      </aside>
      <Panel>
        <div className="flex justify-between gap-2 items-center">
          <h2>{titles[step]}</h2>
          <span className="text-xs bc-muted">Step {step + 1} of 4</span>
        </div>
        <progress className="progress progress-primary w-full mt-3 mb-5" value={step + 1} max="4" />
        {step < 3 ? (
          <div className="bc-assessment-fields grid gap-4 sm:grid-cols-2">
            {fields.map((f) => (
              <div className="bc-field" key={f.key}>
                <label htmlFor={f.options ? undefined : "assessment-" + f.key}>{f.label}</label>
                {f.options ? (
                  <WorkspaceSelect
                    label={f.label}
                    value={values[f.key] || ""}
                    options={f.options.map((option) => ({
                      value: option,
                      label: option === "true" ? "Yes" : option === "false" ? "No" : option,
                    }))}
                    placeholder={
                      f.key === "product" && !values.purpose
                        ? "Select loan purpose first"
                        : "Select"
                    }
                    disabled={busy || (f.key === "product" && !values.purpose)}
                    onChange={(value) => change(f.key, value)}
                  />
                ) : (
                  <input
                    className="input"
                    id={"assessment-" + f.key}
                    type={f.kind || "text"}
                    min={f.key === "coIncome" ? 1 : (limits[f.key]?.[0] ?? 0)}
                    max={limits[f.key]?.[1] ?? 1e9}
                    step={limits[f.key]?.[2] ? 1 : "any"}
                    disabled={busy}
                    aria-invalid={Boolean(values[f.key] && fieldError(f))}
                    value={values[f.key] || ""}
                    onChange={(e) => change(f.key, e.target.value)}
                  />
                )}
                <span className="text-xs bc-muted font-normal">{f.help}</span>
                {values[f.key] && fieldError(f) && (
                  <span className="text-xs text-error" role="alert">
                    {fieldError(f)}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {sections.flat().map((f) => (
              <div key={f.key} className="flex justify-between gap-4 border-b border-base-300 pb-2">
                <span>{f.label}</span>
                <strong>
                  {values[f.key] === "true"
                    ? "Yes"
                    : values[f.key] === "false"
                      ? "No"
                      : values[f.key] || "Not supplied"}
                </strong>
              </div>
            ))}
            <Notice>
              Results are calculated by Django using project heuristics. Your assessment is saved to
              your account.
            </Notice>
          </div>
        )}
        {error && (
          <div role="alert" className="bc-notice mt-3">
            {error}
          </div>
        )}
        <div className="bc-assessment-actions">
          <button
            className="btn btn-outline"
            disabled={step === 0 || busy}
            onClick={() => setStep(step - 1)}
          >
            Back
          </button>
          {step < 3 ? (
            <button className="btn btn-primary" disabled={!valid} onClick={() => setStep(step + 1)}>
              Continue <ArrowRight size={16} />
            </button>
          ) : (
            <button className="btn btn-primary" disabled={busy || !complete} onClick={generate}>
              {busy && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
              {busy ? "Calculating…" : "Generate results"}
            </button>
          )}
        </div>
      </Panel>
    </div>
  );
}
export function Workspace({ route }: { route: string }) {
  if (route === "dashboard") return <BorrowerDashboard />;
  const [title, desc] = descriptions[route] || ["Page not found", "Return to your workspace."];
  if (route === "login" || route === "register")
    return <AccountForm register={route === "register"} />;
  return (
    <div>
      <div className="bc-page-head">
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {route === "assessment" ? (
        <Assessment />
      ) : route === "calculator" ? (
        <AdvancedCalculator />
      ) : route === "offers" ? (
        <OfferView />
      ) : [
          "health",
          "simulator",
          "stress",
          "multi-offers",
          "negotiation",
          "roadmap",
          "glossary",
        ].includes(route) ? (
        <IntelligenceView route={route} />
      ) : route === "reports" ? (
        <ReportLibrary />
      ) : route === "documents" ? (
        <DocumentAnalyzer />
      ) : route === "saved-offers" ? (
        <SavedOffers />
      ) : route === "results" ? (
        <ResultView />
      ) : route === "history" ? (
        <HistoryView />
      ) : route === "personas" ? (
        <PersonasView />
      ) : route === "settings" ? (
        <SettingsPanel />
      ) : route === "admin/personas" ? (
        <PersonaManager />
      ) : route === "admin/questions" ? (
        <QuestionManager />
      ) : route === "admin" || route.startsWith("admin/") ? (
        <AdminView route={route} />
      ) : (
        <Link href="/dashboard" className="btn btn-primary">
          Return to workspace
        </Link>
      )}
    </div>
  );
}
