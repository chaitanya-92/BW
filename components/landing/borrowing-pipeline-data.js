import { ClipboardList, Users, Calculator, WalletCards, Scale } from "lucide-react";

// Keep the original Munnicato five-node branching geometry. The two result
// branches describe complementary outputs, not mutually exclusive decisions.
export const borrowingNodes = [
  {
    id: "topic",
    position: "topic",
    title: "Define the loan",
    subtitle: "Purpose · amount · tenure",
    eyebrow: "01 / PREPARE",
    icon: ClipboardList,
    href: "/assessment",
    detail:
      "Enter the purpose, requested loan amount, product type and repayment period. These inputs establish the borrowing scenario.",
  },
  {
    id: "record",
    position: "record",
    title: "Build your profile",
    subtitle: "Income · expenses · EMIs",
    eyebrow: "02 / ASSESS",
    icon: Users,
    href: "/assessment",
    detail:
      "Answer relevant questions about employment, income, existing obligations and essential expenses. The adaptive form collects the borrower profile.",
  },
  {
    id: "replay",
    position: "replay",
    title: "Evaluate affordability",
    subtitle: "FOIR · cash flow · risk",
    eyebrow: "03 / EVALUATE",
    icon: Calculator,
    href: "/calculator",
    detail:
      "The planned server-side rule engine will validate inputs and calculate repayment capacity. The local calculator already supports illustrative EMI calculations.",
  },
  {
    id: "reflect",
    position: "reflect",
    title: "Understand safe capacity",
    subtitle: "Safe versus lender estimate",
    eyebrow: "04A / CAPACITY",
    icon: WalletCards,
    href: "/results",
    detail:
      "The planned results will explain the borrowing verdict, borrower-safe amount, indicative lender capacity and confidence. These are not approval guarantees.",
  },
  {
    id: "coach",
    position: "coach",
    title: "Compare & negotiate",
    subtitle: "Rate · EMI · total cost",
    eyebrow: "04B / REPAYMENT",
    icon: Scale,
    href: "/offers",
    detail:
      "Explore the repayment and fee inputs, compare loan terms and prepare questions for your lender. Full benchmark comparison requires the backend.",
  },
];

export const borrowingPaths = [
  { id: "topic-record", from: "topic", to: "record", d: "M 270 215 C 286 215 305 215 324 215" },
  { id: "record-replay", from: "record", to: "replay", d: "M 558 215 C 574 215 602 215 624 215" },
  { id: "replay-reflect", from: "replay", to: "reflect", d: "M 858 215 C 897 215 898 116 936 116" },
  { id: "replay-coach", from: "replay", to: "coach", d: "M 858 215 C 897 215 898 314 936 314" },
];
