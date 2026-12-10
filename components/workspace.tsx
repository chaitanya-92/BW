"use client";
import Link from "next/link";
import { useState } from "react";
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
  dashboard: ["Overview", "Explore your borrower workspace."],
  assessment: ["New assessment", "Answer the questions to prepare a borrower profile."],
  results: ["Assessment results", "Review the output of your assessment."],
  calculator: ["Loan calculator", "Explore monthly repayment estimates."],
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
            Local calculator preview. Server-side engine and fair-rate comparison pending.
          </Notice>
        </div>
      </Panel>
    </div>
  );
}
function Auth({ register }: { register: boolean }) {
  return (
    <div className="bc-auth">
      <Panel>
        <h2>{register ? "Create an account" : "Welcome back"}</h2>
        <p className="text-sm mt-2">Account interface preview.</p>
        <div className="space-y-4 mt-5">
          {register && (
            <label className="bc-field">
              Full name
              <input className="input" disabled />
            </label>
          )}
          <label className="bc-field">
            Email
            <input className="input" type="email" disabled />
          </label>
          <label className="bc-field">
            Password
            <input className="input" type="password" disabled />
          </label>
          <button className="btn btn-primary w-full" disabled>
            {register ? "Register" : "Sign in"}
          </button>
          <Notice>Authentication is not connected. No credentials are collected.</Notice>
        </div>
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
type Field = { key: string; label: string; kind?: string; options?: string[]; help: string };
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
      key: "sources",
      label: "Number of income sources",
      kind: "number",
      help: "Income stability.",
    },
  ],
};
function Assessment() {
  const [step, setStep] = useState(0),
    [values, setValues] = useState<Record<string, string>>({});
  const sections = [
    loanFields,
    profileFields,
    [...basicIncome, ...(branches[values.employment] || [])],
    [],
  ];
  const titles = ["Loan details", "About you", "Income and obligations", "Review answers"];
  const fields = sections[step];
  const valid = fields.every(
    (f) =>
      values[f.key] !== undefined &&
      values[f.key] !== "" &&
      (f.kind !== "number" ||
        (Number.isFinite(Number(values[f.key])) &&
          Number(values[f.key]) >= 0 &&
          (!["amount", "tenure", "age", "income"].includes(f.key) || Number(values[f.key]) > 0))),
  );
  return (
    <div className="max-w-3xl">
      <Panel>
        <div className="flex justify-between gap-2 items-center">
          <h2>{titles[step]}</h2>
          <span className="text-xs bc-muted">Step {step + 1} of 4</span>
        </div>
        <progress className="progress progress-primary w-full mt-3 mb-5" value={step + 1} max="4" />
        {step < 3 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => (
              <label className="bc-field" key={f.key}>
                {f.label}
                {f.options ? (
                  <select
                    className="select"
                    value={values[f.key] || ""}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                  >
                    <option value="">Select</option>
                    {f.options.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="input"
                    type={f.kind || "text"}
                    min="0"
                    value={values[f.key] || ""}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                  />
                )}
                <span className="text-xs bc-muted font-normal">Why we ask: {f.help}</span>
              </label>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {sections.flat().map((f) => (
              <div key={f.key} className="flex justify-between gap-4 border-b border-base-300 pb-2">
                <span>{f.label}</span>
                <strong>{values[f.key] || "Not supplied"}</strong>
              </div>
            ))}
            <Notice>
              Review UI only. Result generation requires the Django decision engine and validation
              API. Answers remain in this page's memory.
            </Notice>
          </div>
        )}
        <div className="flex justify-between mt-6">
          <button
            className="btn btn-outline"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
          >
            Back
          </button>
          {step < 3 ? (
            <button className="btn btn-primary" disabled={!valid} onClick={() => setStep(step + 1)}>
              Continue <ArrowRight size={16} />
            </button>
          ) : (
            <button className="btn btn-primary" disabled>
              Generate results (API pending)
            </button>
          )}
        </div>
      </Panel>
    </div>
  );
}
function Links({
  items,
}: {
  items: { title: string; href: string; icon: typeof ClipboardList; text?: string }[];
}) {
  return (
    <div className="bc-cards">
      {items.map((i) => (
        <Panel key={i.href}>
          <div className="bc-icon-tile">
            <i.icon size={19} />
          </div>
          <h3>{i.title}</h3>
          {i.text && <p className="text-xs mt-2">{i.text}</p>}
          <Link className="btn btn-outline btn-sm mt-4" href={i.href}>
            Open <ArrowRight size={14} />
          </Link>
        </Panel>
      ))}
    </div>
  );
}
export function Workspace({ route }: { route: string }) {
  const [title, desc] = descriptions[route] || ["Page not found", "Return to your workspace."];
  if (route === "login" || route === "register") return <Auth register={route === "register"} />;
  return (
    <div>
      <div className="bc-page-head">
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {route === "dashboard" ? (
        <>
          <Links
            items={[
              {
                title: "New assessment",
                href: "/assessment",
                icon: ClipboardList,
                text: "Prepare your borrower profile.",
              },
              {
                title: "Loan calculator",
                href: "/calculator",
                icon: Calculator,
                text: "Explore repayments.",
              },
              {
                title: "Offer comparison",
                href: "/offers",
                icon: Scale,
                text: "Review proposed terms.",
              },
              {
                title: "Assessment history",
                href: "/history",
                icon: History,
                text: "View saved assessments when connected.",
              },
            ]}
          />
          <div className="mt-4">
            <Notice>Frontend preview · Django and PostgreSQL integration pending.</Notice>
          </div>
        </>
      ) : route === "assessment" ? (
        <Assessment />
      ) : route === "calculator" || route === "offers" ? (
        <Calc offer={route === "offers"} />
      ) : route === "results" ? (
        <>
          <div className="bc-cards mb-4">
            {[
              "Borrowing verdict",
              "Borrower-safe amount",
              "Lender-side estimate",
              "Fair-rate band",
              "Stress test",
              "Negotiation card",
            ].map((s) => (
              <Panel key={s}>
                <h3>{s}</h3>
                <p className="mt-3">No calculated result</p>
              </Panel>
            ))}
          </div>
          <Notice>
            Results are unavailable until the server-side engine is connected. No fake
            recommendations are shown.
          </Notice>
          <Link className="btn btn-primary mt-4" href="/assessment">
            New assessment
          </Link>
        </>
      ) : route === "history" ? (
        <Panel>
          <h2>Saved assessments</h2>
          <p className="mt-2">No connected account or assessment records.</p>
          <Link className="btn btn-primary btn-sm mt-4" href="/assessment">
            New assessment
          </Link>
        </Panel>
      ) : route === "personas" ? (
        <>
          <div className="bc-cards">
            {[
              ["Salaried engineer", "Stable salary and existing EMI"],
              ["Self-employed trader", "Business income and documented earnings"],
              ["Gig worker", "Variable income and multiple sources"],
            ].map(([n, d]) => (
              <Panel key={n}>
                <div className="bc-icon-tile">
                  <Users size={19} />
                </div>
                <h3>{n}</h3>
                <p className="mt-2 text-xs">{d}</p>
                <button className="btn btn-outline btn-sm mt-4" disabled>
                  Load persona (pending)
                </button>
              </Panel>
            ))}
          </div>
        </>
      ) : route === "settings" ? (
        <Panel>
          <h2>Appearance</h2>
          <div className="flex items-center gap-3 mt-4">
            <span className="rounded-full bg-primary h-8 w-8" />
            <div>
              <strong>Botanical Light</strong>
              <p className="text-xs">Manrope · Geist Mono</p>
            </div>
          </div>
          <div className="mt-5">
            <Notice>Account and data settings require authentication.</Notice>
          </div>
        </Panel>
      ) : route === "admin" ? (
        <>
          <Notice>
            Administrator layout preview only. No administrative privileges or actual data exposed.
          </Notice>
          <div className="mt-4">
            <Links
              items={[
                { title: "Questions", href: "/admin/questions", icon: BookOpen },
                { title: "Rule sets", href: "/admin/rules", icon: Settings },
                { title: "Demo personas", href: "/admin/personas", icon: Users },
                { title: "Usage reports", href: "/admin/reports", icon: FileBarChart },
              ]}
            />
          </div>
        </>
      ) : route.startsWith("admin/") ? (
        <Panel>
          <div className="flex items-center justify-between gap-3">
            <h2>{title}</h2>
            <button className="btn btn-primary btn-sm" disabled>
              {route === "admin/reports" ? "Export" : "Add new"}
            </button>
          </div>
          {route === "admin/rules" ? (
            <div className="overflow-x-auto mt-4">
              <table className="table">
                <thead>
                  <tr>
                    <th>Income segment</th>
                    <th>Safe FOIR</th>
                    <th>Lender FOIR</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Salaried", "40%", "55%"],
                    ["Self-employed", "35%", "50%"],
                    ["Informal / gig", "30%", "40%"],
                  ].map((x) => (
                    <tr key={x[0]}>
                      {x.map((v, i) => (
                        <td key={i}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center bc-muted">No connected records.</div>
          )}
          <Notice>
            Read-only preview. Administrator authentication, CRUD and rule versioning are pending.
          </Notice>
        </Panel>
      ) : (
        <Link href="/dashboard" className="btn btn-primary">
          Return to workspace
        </Link>
      )}
    </div>
  );
}
