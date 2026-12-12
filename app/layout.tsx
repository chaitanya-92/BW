import type { Metadata } from "next";
import { Manrope, Geist_Mono } from "next/font/google";
import "./globals.css";
import AppToast from "../components/ui/AppToast";
import PersistentShell from "../components/PersistentShell";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const geist = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: "Borrower's Copilot",
  description: "A borrower-first loan self-assessment platform.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="borrower-light" className={manrope.variable + " " + geist.variable}>
      <body>
        <PersistentShell>{children}</PersistentShell>
        <AppToast />
      </body>
    </html>
  );
}
