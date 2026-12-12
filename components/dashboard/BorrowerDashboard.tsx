"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, guestResult } from "../workspace/api";
import { ContentSkeleton } from "../ui/ContentSkeleton";
import { DashboardIntelligence } from "../workspace/IntelligenceViews";
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  ClipboardList,
  FileClock,
  WalletCards,
  Scale,
  ShieldCheck,
  Users,
  ChartNoAxesCombined,
  CircleHelp,
  Check,
} from "lucide-react";
import { motion } from "motion/react";
import { useStudioMotion } from "../motion/StudioMotionPolicy.jsx";

const shortcuts = [
  { href: "/assessment", label: "New assessment", icon: ClipboardList },
  { href: "/calculator", label: "Loan calculator", icon: Calculator },
  { href: "/offers", label: "Review lender offer", icon: Scale },
  { href: "/personas", label: "Demo personas", icon: Users },
];

const metrics = [
  { label: "Borrower-safe amount", detail: "Awaiting assessment", icon: WalletCards },
  { label: "Lender-side estimate", detail: "Awaiting assessment", icon: ChartNoAxesCombined },
  { label: "Saved assessments", detail: "Account storage not connected", icon: FileClock },
];

const stages = [
  { title: "Loan details", subtitle: "Purpose, amount and tenure" },
  { title: "Borrower profile", subtitle: "Employment and income" },
  { title: "Financial obligations", subtitle: "Expenses and existing EMIs" },
  { title: "Review and results", subtitle: "Validate and evaluate" },
];

const formatMoney = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

function QuickRepayment() {
  const [amount, setAmount] = useState("300000");
  const [rate, setRate] = useState("12");
  const [tenure, setTenure] = useState("36");
  const principal = Number(amount);
  const annualRate = Number(rate);
  const months = Number(tenure);
  const valid =
    [amount, rate, tenure].every((value) => value.trim() !== "") &&
    Number.isFinite(principal) &&
    principal > 0 &&
    principal <= 1000000000 &&
    Number.isFinite(annualRate) &&
    annualRate >= 0 &&
    annualRate <= 100 &&
    Number.isInteger(months) &&
    months >= 1 &&
    months <= 600;
  const monthlyRate = annualRate / 1200;
  const emi = valid
    ? monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate) / -Math.expm1(-months * Math.log1p(monthlyRate))
    : 0;
  const interest = valid ? Math.max(0, emi * months - principal) : 0;
  const total = principal + interest;
  const principalShare = valid ? (principal / total) * 100 : 0;
  const policy = useStudioMotion();

  return (
    <section className="bc-panel bd-panel" aria-labelledby="bd-repayment-heading">
      <div className="bd-section-heading">
        <div>
          <h2 id="bd-repayment-heading">Quick repayment estimate</h2>
          <p>Explore illustrative terms without starting an assessment.</p>
        </div>
        <Link href="/calculator" className="btn btn-outline btn-sm">
          Full calculator <ArrowUpRight size={14} />
        </Link>
      </div>
      <div className="bd-calculator-fields">
        <label className="bc-field">
          Loan amount (₹)
          <input
            className="input"
            type="number"
            min="1"
            max="1000000000"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <label className="bc-field">
          Annual interest (%)
          <input
            className="input"
            type="number"
            min="0"
            max="100"
            step="any"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
          />
        </label>
        <label className="bc-field">
          Tenure (months)
          <input
            className="input"
            type="number"
            min="1"
            max="600"
            step="1"
            value={tenure}
            onChange={(event) => setTenure(event.target.value)}
          />
        </label>
      </div>
      {!valid ? (
        <p className="bc-notice mt-3" role="alert">
          Enter a positive amount up to ₹100 crore, an annual rate from 0 to 100%, and a whole-month
          tenure from 1 to 600.
        </p>
      ) : (
        <div className="bd-repayment-output" aria-live="polite">
          <div className="bd-output-grid">
            <div>
              <span>Monthly EMI</span>
              <strong className="text-primary" data-testid="dashboard-emi">
                {formatMoney(emi)}
              </strong>
            </div>
            <div>
              <span>Total interest</span>
              <strong>{formatMoney(interest)}</strong>
            </div>
            <div>
              <span>Total repayment</span>
              <strong>{formatMoney(total)}</strong>
            </div>
          </div>
          <div
            className="bd-repayment-bar"
            role="img"
            aria-label={
              "Principal " +
              Math.round(principalShare) +
              " percent; interest " +
              Math.round(100 - principalShare) +
              " percent"
            }
          >
            <motion.span
              initial={false}
              animate={{ width: principalShare + "%" }}
              transition={{ duration: policy.duration(220), ease: [0.2, 0.75, 0.25, 1] }}
            />
          </div>
          <div className="bd-legend">
            <span>
              <i className="bd-principal-key" /> Principal
            </span>
            <span>
              <i className="bd-interest-key" /> Interest
            </span>
          </div>
        </div>
      )}
      <p className="bd-footnote">
        Local fixed-rate amortization example. Excludes fees; not an affordability verdict or lender
        quote.
      </p>
    </section>
  );
}

export default function BorrowerDashboard() {
  const [records, setRecords] = useState<
    Array<{
      id: number;
      createdAt: string;
      answers: { amount: number };
      result: { verdict: string; safeAmount: number; lenderAmount: number };
    }>
  >([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [guest, setGuest] = useState(null);
  useEffect(() => {
    setGuest(guestResult());
  }, []);
  useEffect(() => {
    let live = true;
    api("assessments")
      .then((rows) => {
        if (live) {
          setRecords(rows);
          setConnected(true);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, []);
  const latest = records[0];
  if (loading) return <ContentSkeleton heading label="Loading overview…" />;
  return (
    <div className="bd-dashboard" data-testid="borrower-dashboard">
      <header className="bd-page-header">
        <div>
          <h1>Overview</h1>
          <p>Understand your borrowing position and take your next step.</p>
        </div>
        <div className="bd-actions">
          <Link href="/history" className="btn btn-outline btn-sm">
            <FileClock size={15} /> History
          </Link>
          <Link href="/assessment" className="btn btn-primary btn-sm">
            New assessment <ArrowRight size={15} />
          </Link>
        </div>
      </header>

      <section className="bc-panel bd-next" aria-labelledby="bd-next-heading">
        <div className="bd-next-content">
          <span className="bd-icon">
            <ClipboardList size={23} />
          </span>
          <div>
            <span className="bd-kicker">YOUR NEXT STEP</span>
            <h2 id="bd-next-heading">Start your borrowing assessment</h2>
            <p>
              Build your financial profile to understand affordability, borrowing capacity and
              repayment options.
            </p>
          </div>
        </div>
        <Link href="/assessment" className="btn btn-primary">
          Start assessment <ArrowRight size={16} />
        </Link>
      </section>

      <section className="bd-stats" aria-label="Borrowing summary">
        {metrics.map(({ label, detail, icon: Icon }, index) => (
          <article className="bc-panel bd-stat" key={label}>
            <Icon size={21} className="text-primary" aria-hidden="true" />
            <div>
              <h2>{label}</h2>
              <p>
                {connected
                  ? index === 2
                    ? "Saved to your account"
                    : latest
                      ? "Latest assessment"
                      : "Awaiting assessment"
                  : detail}
              </p>
            </div>
            <strong aria-label={!connected || (index !== 2 && !latest) ? "Unavailable" : undefined}>
              {index === 2 && connected
                ? records.length
                : latest && index < 2
                  ? formatMoney(index === 0 ? latest.result.safeAmount : latest.result.lenderAmount)
                  : "—"}
            </strong>
          </article>
        ))}
      </section>

      <DashboardIntelligence record={latest || guest} />
      <div className="bd-main-grid">
        <QuickRepayment />
        <section className="bc-panel bd-panel" aria-labelledby="bd-progress-heading">
          <div className="bd-section-heading">
            <div>
              <h2 id="bd-progress-heading">Assessment journey</h2>
              <p>Four steps to prepare your borrower profile.</p>
            </div>
            <ClipboardList size={19} className="text-primary shrink-0" aria-hidden="true" />
          </div>
          <ol className="bd-stages">
            {stages.map((stage, index) => (
              <li key={stage.title}>
                <span className="bd-stage-number">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <strong>{stage.title}</strong>
                  <p>{stage.subtitle}</p>
                </div>
                {index === 0 && (
                  <ArrowRight size={15} className="text-primary" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>
          <Link href="/assessment" className="btn btn-outline btn-sm w-full">
            Open questionnaire <ArrowRight size={14} />
          </Link>
        </section>
      </div>

      <div className="bd-main-grid">
        <section className="bc-panel bd-panel" aria-labelledby="bd-recent-heading">
          <div className="bd-section-heading">
            <div>
              <h2 id="bd-recent-heading">Recent assessments</h2>
              <p>Your completed assessments will appear here.</p>
            </div>
            <Link href="/history" className="btn btn-outline btn-sm">
              View history <ArrowUpRight size={14} />
            </Link>
          </div>
          {records.length ? (
            <div className="space-y-2">
              {records.slice(0, 3).map((row) => (
                <Link
                  className="flex justify-between gap-3 bc-notice"
                  key={row.id}
                  href={"/results?id=" + row.id}
                >
                  <span>
                    {new Date(row.createdAt).toLocaleDateString("en-IN")} ·{" "}
                    {formatMoney(row.answers.amount)}
                  </span>
                  <strong>{row.result.verdict}</strong>
                </Link>
              ))}
            </div>
          ) : (
            <div className="bd-empty">
              <FileClock size={25} className="text-primary" aria-hidden="true" />
              <strong>No connected assessment records</strong>
              <p>
                {connected
                  ? "Start an assessment to create your first record."
                  : "Check the backend connection to retrieve saved history."}
              </p>
            </div>
          )}
        </section>
        <section className="bc-panel bd-panel" aria-labelledby="bd-quick-heading">
          <div className="bd-section-heading">
            <div>
              <h2 id="bd-quick-heading">Quick access</h2>
              <p>Open a tool directly.</p>
            </div>
          </div>
          <div className="bd-shortcuts">
            {shortcuts.map(({ href, label, icon: Icon }) => (
              <Link href={href} key={href} className="btn btn-outline">
                <Icon size={16} className="text-primary shrink-0" />
                <span>{label}</span>
                <ArrowRight size={14} className="shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="bc-panel bd-status" aria-label="Workspace status">
        <ShieldCheck size={20} className="text-primary shrink-0" />
        <div>
          <h2>{connected ? "Account connected" : "Records unavailable"}</h2>
          <p>
            {connected
              ? "Your assessments are saved to your account."
              : "Assessment records could not be loaded. Check the backend and try again."}
          </p>
        </div>
        <Link href="/settings" className="btn btn-outline btn-sm">
          <CircleHelp size={14} /> Workspace settings
        </Link>
      </section>
      <div className="bd-footnote flex gap-2 items-center">
        <Check size={14} className="text-primary" /> No live bank integrations or credit bureau
        requests.
      </div>
    </div>
  );
}
