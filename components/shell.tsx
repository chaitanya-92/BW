"use client";

import Link from "next/link";
import { WalletCards } from "lucide-react";
import WorkspaceChrome from "./workspace/WorkspaceChrome";

export function Brand() {
  return (
    <Link href="/" className="bc-brand">
      <span className="bc-mark">
        <WalletCards size={19} />
      </span>
      <span>Borrower's Copilot</span>
    </Link>
  );
}

export function Footer() {
  return (
    <footer className="bc-footer">
      Borrower's Copilot · Indicative self-assessment, not a loan approval or lender commitment.
    </footer>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceChrome Brand={Brand} Footer={Footer}>
      {children}
    </WorkspaceChrome>
  );
}
