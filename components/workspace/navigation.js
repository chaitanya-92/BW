import {
  LayoutDashboard,
  ClipboardList,
  ChartNoAxesCombined,
  Calculator,
  Scale,
  History,
  Users,
  Settings,
  LogIn,
  ShieldCheck,
  BookOpen,
  SlidersHorizontal,
  FileBarChart,
  FileText,
  HeartPulse,
  ShieldAlert,
  MessagesSquare,
  Route,
} from "lucide-react";

export const groups = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/assessment", label: "New assessment", icon: ClipboardList },
      { href: "/results", label: "Results", icon: ChartNoAxesCombined },
      { href: "/health", label: "Financial health", icon: HeartPulse },
    ],
  },
  {
    label: "Financial tools",
    items: [
      { href: "/calculator", label: "Loan calculator", icon: Calculator },
      { href: "/simulator", label: "What-if simulator", icon: SlidersHorizontal },
      { href: "/stress", label: "Stress simulator", icon: ShieldAlert },
      { href: "/offers", label: "Offer comparison", icon: Scale },
      { href: "/multi-offers", label: "Compare lenders", icon: Scale },
      { href: "/documents", label: "Loan document analyzer", icon: FileText },
      { href: "/negotiation", label: "Negotiation assistant", icon: MessagesSquare },
      { href: "/roadmap", label: "Readiness roadmap", icon: Route },
    ],
  },
  {
    label: "My records",
    items: [
      { href: "/history", label: "Assessment history", icon: History },
      { href: "/saved-offers", label: "Saved offers", icon: BookOpen },
      { href: "/reports", label: "My reports", icon: FileBarChart },
    ],
  },
  {
    label: "Resources",
    items: [
      { href: "/glossary", label: "Financial glossary", icon: BookOpen },
      { href: "/personas", label: "Demo personas", icon: Users },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/settings", label: "Settings", icon: Settings },
      { href: "/login", label: "Sign in", icon: LogIn },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin", label: "Admin overview", icon: ShieldCheck },
      { href: "/admin/questions", label: "Questions", icon: BookOpen },
      { href: "/admin/rules", label: "Rule sets", icon: SlidersHorizontal },
      { href: "/admin/personas", label: "Demo management", icon: Users },
      { href: "/admin/reports", label: "Reports", icon: FileBarChart },
    ],
  },
];
export const items = groups.flatMap((group) => group.items);
