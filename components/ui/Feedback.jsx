"use client";
import { useEffect, useRef, useId } from "react";
import { LoaderCircle, AlertTriangle, WalletCards, ArrowRightLeft } from "lucide-react";
export function PageLoader({ label = "Loading…", branded = false }) {
  if (branded)
    return (
      <div
        className="bc-brand-loader"
        role="status"
        aria-live="polite"
        data-testid="branded-loader"
      >
        <div className="bc-loader-emblem" aria-hidden="true">
          <WalletCards size={27} strokeWidth={1.7} />
        </div>
        <strong>Borrower's Copilot</strong>
        <span className="bc-loader-track" aria-hidden="true">
          <span />
        </span>
        <span className="bc-loader-label">{label}</span>
      </div>
    );
  return (
    <div className="bc-loading-state" role="status" aria-live="polite">
      <span className="bc-inline-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  busy = false,
  onCancel,
  onConfirm,
  danger = false,
  details = null,
  wide = false,
}) {
  const ref = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) {
      d.showModal();
      d.querySelector("[data-confirm-cancel]")?.focus();
    } else if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={"bc-confirm-dialog" + (wide ? " bc-confirm-wide" : "")}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) onCancel();
      }}
    >
      <div className="bc-confirm-body">
        {danger ? (
          <AlertTriangle size={24} className="text-error" aria-hidden="true" />
        ) : (
          <ArrowRightLeft size={24} className="text-primary" aria-hidden="true" />
        )}
        <h2 id={titleId}>{title}</h2>
        <p id={descriptionId} className="break-words">
          {description}
        </p>
        {details}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            data-confirm-cancel
            className="btn btn-outline"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className={"btn " + (danger ? "btn-error" : "btn-primary")}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy && <LoaderCircle size={16} className="bc-auth-spinner" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
