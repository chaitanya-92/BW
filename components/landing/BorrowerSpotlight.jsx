"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Store,
  Bike,
  GraduationCap,
  House,
  CheckCircle2,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import SpotlightCard from "../reactbits/SpotlightCard/SpotlightCard";

const scenarios = [
  {
    id: "salary",
    title: "Salaried engineer",
    subtitle: "Stable monthly income",
    icon: BriefcaseBusiness,
    income: 55000,
    expenses: 22000,
    existingEmi: 6000,
    loan: 300000,
    tenure: 36,
    focus: "Evaluate remaining cash flow after the new EMI and existing obligations.",
  },
  {
    id: "business",
    title: "Self-employed trader",
    subtitle: "Variable business earnings",
    icon: Store,
    income: 70000,
    expenses: 32000,
    existingEmi: 10000,
    loan: 500000,
    tenure: 48,
    focus:
      "Distinguish documented income from business turnover and allow for seasonal variability.",
  },
  {
    id: "gig",
    title: "Gig worker",
    subtitle: "Multiple income sources",
    icon: Bike,
    income: 32000,
    expenses: 19000,
    existingEmi: 2500,
    loan: 100000,
    tenure: 24,
    focus: "Test repayment resilience during a low-income month.",
  },
  {
    id: "education",
    title: "Education borrower",
    subtitle: "Planning study costs",
    icon: GraduationCap,
    income: 42000,
    expenses: 25000,
    existingEmi: 4000,
    loan: 400000,
    tenure: 60,
    focus: "Review funding needs, repayment timing and any co-borrower obligations.",
  },
  {
    id: "household",
    title: "Household borrower",
    subtitle: "Existing financial obligations",
    icon: House,
    income: 60000,
    expenses: 35000,
    existingEmi: 12000,
    loan: 200000,
    tenure: 36,
    focus: "Account for all current obligations and preserve room for essential expenses.",
  },
];

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

export default function BorrowerSpotlight() {
  const [active, setActive] = useState(scenarios[0].id);
  const reduced = useReducedMotion();
  const scenario = scenarios.find((item) => item.id === active) ?? scenarios[0];
  const Icon = scenario.icon;
  const remaining = scenario.income - scenario.expenses - scenario.existingEmi;

  return (
    <div className="bc-persona-explorer" data-testid="borrower-spotlight">
      <div className="bc-persona-list" role="group" aria-label="Illustrative borrower profiles">
        {scenarios.map((item) => (
          <SpotlightCard
            key={item.id}
            theme="light"
            spotlightColor="#2D705A"
            intensity={0.25}
            borderGlow={0.42}
            spotlightSize={180}
            proximity={0}
            ambient={false}
            flare={false}
            className={"bc-persona-card" + (active === item.id ? " is-selected" : "")}
          >
            <button
              type="button"
              className="bc-persona-select"
              aria-pressed={active === item.id}
              onClick={() => setActive(item.id)}
            >
              <span className="bc-persona-icon">
                <item.icon size={19} aria-hidden="true" />
              </span>
              <span className="bc-persona-label">
                <strong>{item.title}</strong>
                <small>{item.subtitle}</small>
              </span>
              {active === item.id && (
                <CheckCircle2 size={16} className="text-primary shrink-0" aria-hidden="true" />
              )}
            </button>
          </SpotlightCard>
        ))}
      </div>
      <SpotlightCard
        theme="light"
        spotlightColor="#2D705A"
        intensity={0.18}
        borderGlow={0.35}
        proximity={0}
        ambient={false}
        flare={false}
        className="bc-persona-detail"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={scenario.id}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -5 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
          >
            <div className="bc-persona-detail-head">
              <span className="bc-persona-icon">
                <Icon size={23} />
              </span>
              <div>
                <span className="bc-mini-label">ILLUSTRATIVE PROFILE</span>
                <h3>{scenario.title}</h3>
                <p className="bc-muted">{scenario.subtitle}</p>
              </div>
            </div>
            <div className="bc-persona-metrics">
              {[
                ["Monthly income", money(scenario.income)],
                ["Essential expenses", money(scenario.expenses)],
                ["Existing EMIs", money(scenario.existingEmi)],
                ["Requested loan", money(scenario.loan)],
              ].map(([label, value]) => (
                <div className="bc-persona-metric" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <div className="bc-persona-budget">
              <div className="flex justify-between items-center gap-3">
                <span className="text-xs bc-muted">Remaining before new loan EMI</span>
                <strong className="text-primary">{money(remaining)}</strong>
              </div>
              <div className="bc-persona-budget-track" aria-label="Illustrative income allocation">
                <span
                  style={{
                    width: (scenario.expenses / scenario.income) * 100 + "%",
                    background: "#A4BBAA",
                  }}
                />
                <span
                  style={{
                    width: (scenario.existingEmi / scenario.income) * 100 + "%",
                    background: "#697D4C",
                  }}
                />
                <span
                  style={{
                    width: (remaining / scenario.income) * 100 + "%",
                    background: "#2D705A",
                  }}
                />
              </div>
              <div className="bc-persona-legend">
                <span>
                  <i style={{ background: "#A4BBAA" }} /> Expenses
                </span>
                <span>
                  <i style={{ background: "#697D4C" }} /> Existing EMIs
                </span>
                <span>
                  <i style={{ background: "#2D705A" }} /> Remaining
                </span>
              </div>
            </div>
            <div className="bc-persona-focus">
              <span className="bc-mini-label">ASSESSMENT FOCUS · {scenario.tenure} MONTHS</span>
              <p>{scenario.focus}</p>
            </div>
            <p className="text-xs bc-muted mt-3">
              Sample inputs only. Remaining cash is not a safe EMI limit or a loan approval.
            </p>
          </motion.div>
        </AnimatePresence>
        <div className="bc-persona-actions">
          <Link href="/assessment" className="btn btn-primary btn-sm">
            Start your assessment <ArrowRight size={15} />
          </Link>
          <Link href="/personas" className="btn btn-outline btn-sm">
            Explore persona screens
          </Link>
        </div>
      </SpotlightCard>
    </div>
  );
}
