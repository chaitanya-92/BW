"use client";
import { useEffect, useRef } from "react";
import { LoaderCircle, AlertTriangle, WalletCards } from "lucide-react";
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
}) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="bc-confirm-dialog"
      aria-labelledby="bc-confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) onCancel();
      }}
    >
      <div className="bc-confirm-body">
        <AlertTriangle size={24} aria-hidden="true" />
        <h2 id="bc-confirm-title">{title}</h2>
        <p>{description}</p>
        <div className="flex justify-end gap-2">
          <button className="btn btn-outline" disabled={busy} onClick={onCancel} autoFocus>
            Cancel
          </button>
          <button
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
