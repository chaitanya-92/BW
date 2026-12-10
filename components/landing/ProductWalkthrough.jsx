"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, X } from "lucide-react";
import { tour } from "./landing-data";
import FeaturePreview from "./FeaturePreview";

// Adapted from Munnicato's seven-step ProductWalkthrough.
export default function ProductWalkthrough({ open, onClose }) {
  const dialog = useRef(null);
  const heading = useRef(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const element = dialog.current;
    if (open && !element.open) {
      setStep(0);
      element.showModal();
    }
    if (!open && element.open) element.close();
  }, [open]);
  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [step, open]);
  const item = tour[step];
  return (
    <dialog
      ref={dialog}
      className="bc-tour-dialog"
      aria-labelledby="bc-tour-title"
      onCancel={onClose}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
    >
      <div className="bc-tour-inner">
        <header className="bc-tour-header">
          <div className="bc-icon-tile !mb-0">
            <BookOpen size={21} />
          </div>
          <div>
            <h2 id="bc-tour-title">Discover Borrower's Copilot</h2>
            <p className="bc-muted text-xs">
              Step {step + 1} of {tour.length} · Product tour
            </p>
          </div>
          <button
            className="btn btn-ghost btn-square btn-sm ml-auto"
            aria-label="Close walkthrough"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </header>
        <div className="bc-tour-track" aria-label="Walkthrough steps">
          {tour.map((x, i) => (
            <button
              key={x.title}
              type="button"
              aria-label={"Step " + (i + 1) + ": " + x.title}
              aria-current={i === step ? "step" : undefined}
              className={i <= step ? "is-filled" : ""}
              onClick={() => setStep(i)}
            />
          ))}
        </div>
        <div className="bc-tour-body">
          <FeaturePreview item={item} />
          <h3 ref={heading} tabIndex={-1}>
            {item.title}
          </h3>
          <p>{item.description}</p>
          <Link href={item.destination} onClick={onClose} className="btn btn-outline btn-sm mt-4">
            Open screen <ArrowRight size={15} />
          </Link>
        </div>
        <footer className="bc-tour-footer">
          <button
            className="btn btn-ghost"
            onClick={() => (step === 0 ? onClose() : setStep(step - 1))}
          >
            {step === 0 ? (
              "Skip tour"
            ) : (
              <>
                <ArrowLeft size={15} /> Back
              </>
            )}
          </button>
          <button
            className="btn btn-primary"
            onClick={() => (step === tour.length - 1 ? onClose() : setStep(step + 1))}
          >
            {step === tour.length - 1 ? "Finish tour" : "Next"} <ArrowRight size={15} />
          </button>
        </footer>
      </div>
    </dialog>
  );
}
