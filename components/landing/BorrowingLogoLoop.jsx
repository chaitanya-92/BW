"use client";
import React, { useState } from "react";
import {
  WalletCards,
  Calculator,
  ChartNoAxesCombined,
  Scale,
  ShieldCheck,
  ClipboardList,
  Users,
  BookOpen,
} from "lucide-react";

// Product capabilities, not third-party company logos or endorsements.
// The two identical rows make a seamless, compositor-only Logo Loop.
const skills = [
  { label: "Safe borrowing capacity", icon: WalletCards },
  { label: "EMI & tenure", icon: Calculator },
  { label: "Income stress scenarios", icon: ChartNoAxesCombined },
  { label: "Lender offer review", icon: Scale },
  { label: "Transparent rules", icon: ShieldCheck },
  { label: "Adaptive assessment", icon: ClipboardList },
  { label: "Borrower profiles", icon: Users },
  { label: "Financial glossary", icon: BookOpen },
];

export default function BorrowingLogoLoop() {
  const [paused, setPaused] = useState(false);
  return (
    <section
      className={"ml-skill-marquee ml-logo-loop" + (paused ? " is-paused" : "")}
      aria-label="Borrowing tools: safe capacity, EMI, stress scenarios, offer review, transparent rules, adaptive assessment, borrower profiles and financial glossary"
    >
      <div className="ml-skill-track ml-logo-loop-track" aria-hidden="true">
        {[0, 1].map((copy) => (
          <div className="ml-skill-half ml-logo-loop-group" key={copy}>
            {skills.map(({ label, icon: Icon }) => (
              <span className="ml-skill-item ml-logo-loop-item" key={label}>
                <Icon size={22} strokeWidth={1.6} />
                <span>{label}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="bc-marquee-control"
        aria-label={paused ? "Resume capability marquee" : "Pause capability marquee"}
        aria-pressed={paused}
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume" : "Pause"}
      </button>
    </section>
  );
}
