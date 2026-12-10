"use client";
import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, ClipboardList, WalletCards, Calculator, Scale } from "lucide-react";

const steps = [
  { title: "Assess", detail: "Enter your loan details", icon: ClipboardList },
  { title: "Understand", detail: "Know your capacity", icon: WalletCards },
  { title: "Compare", detail: "Review repayment terms", icon: Calculator },
  { title: "Negotiate", detail: "Prepare for the lender", icon: Scale },
];

export default function BorrowingFlow() {
  const reduced = useReducedMotion();
  return (
    <section
      className="ml-journey"
      aria-label="Borrowing journey: Assess, Understand, Compare, Negotiate"
    >
      <div className="ml-journey-inner">
        {steps.map(({ title, detail, icon: Icon }, index) => (
          <React.Fragment key={title}>
            {index > 0 ? (
              <div className="ml-journey-connector" aria-hidden="true">
                <motion.div
                  className="ml-journey-connector-fill"
                  initial={reduced ? false : { scaleX: 0, opacity: 0.3 }}
                  whileInView={{ scaleX: 1, opacity: 1 }}
                  viewport={{ once: true, amount: 0.7 }}
                  transition={{ duration: reduced ? 0 : 0.65, delay: reduced ? 0 : index * 0.18 }}
                />
              </div>
            ) : null}
            <motion.div
              className="ml-journey-step"
              initial={reduced ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: reduced ? 0 : 0.5, delay: reduced ? 0 : index * 0.18 }}
            >
              <span className="ml-journey-icon">
                <Icon size={19} aria-hidden="true" />
                {index === 3 ? (
                  <Check className="ml-journey-check" size={10} aria-hidden="true" />
                ) : null}
              </span>
              <span className="ml-journey-label">{title}</span>
              <span className="ml-journey-caption">{detail}</span>
            </motion.div>
          </React.Fragment>
        ))}
      </div>
    </section>
  );
}
