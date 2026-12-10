"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  WalletCards,
  LayoutDashboard,
  ClipboardList,
  Calculator,
  Scale,
  History,
  Users,
  Settings,
  ShieldCheck,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  FileBarChart,
  LogIn,
  BookOpen,
  SlidersHorizontal,
  ChartNoAxesCombined,
} from "lucide-react";
import { WorkspaceDock } from "./dock";

const groups = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/assessment", label: "New assessment", icon: ClipboardList },
      { href: "/results", label: "Results", icon: ChartNoAxesCombined },
      { href: "/calculator", label: "Loan calculator", icon: Calculator },
      { href: "/offers", label: "Offer comparison", icon: Scale },
      { href: "/history", label: "Assessment history", icon: History },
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
    label: "Administration preview",
    items: [
      { href: "/admin", label: "Admin overview", icon: ShieldCheck },
      { href: "/admin/questions", label: "Questions", icon: BookOpen },
      { href: "/admin/rules", label: "Rule sets", icon: SlidersHorizontal },
      { href: "/admin/personas", label: "Demo management", icon: Users },
      { href: "/admin/reports", label: "Reports", icon: FileBarChart },
    ],
  },
];

export function Brand() {
  return (
    <Link href="/" className="bc-brand">
      <span className="bc-mark">
        <WalletCards size={19} />
      </span>
      Borrower's Copilot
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

function Sidebar({
  collapsed,
  mobile,
  toggle,
  close,
}: {
  collapsed: boolean;
  mobile: boolean;
  toggle: () => void;
  close: () => void;
}) {
  const path = usePathname();
  return (
    <aside
      className={["bc-sidebar", collapsed ? "collapsed" : "", mobile ? "open" : ""].join(" ")}
      aria-label="Workspace navigation"
    >
      <button
        className="btn btn-ghost btn-sm mb-2"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        onClick={toggle}
      >
        {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
      </button>
      {groups.map((group) => (
        <div key={group.label}>
          {!collapsed && <div className="bc-group-title">{group.label}</div>}
          {group.items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              aria-label={item.label}
              aria-current={path === item.href ? "page" : undefined}
              onClick={close}
              className={"bc-side-link " + (path === item.href ? "active" : "")}
            >
              <item.icon size={17} className="shrink-0" />
              {!collapsed && item.label}
            </Link>
          ))}
        </div>
      ))}
    </aside>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const auth = path === "/login" || path === "/register";

  return (
    <>
      <header className="bc-workspace-header">
        <div className="bc-header-inner">
          <div className="flex items-center gap-2">
            {!auth && (
              <button
                className="btn btn-ghost btn-sm bc-mobile-toggle"
                aria-label="Toggle navigation"
                aria-expanded={mobile}
                onClick={() => setMobile(!mobile)}
              >
                <Menu size={18} />
              </button>
            )}
            <Brand />
          </div>
          {!auth && <WorkspaceDock />}
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs bc-muted">UI preview · guest</span>
            <Link href="/login" className="btn btn-outline btn-sm">
              Sign in
            </Link>
          </div>
        </div>
      </header>
      {auth ? (
        <main>{children}</main>
      ) : (
        <div className="bc-shell">
          <Sidebar
            collapsed={collapsed}
            mobile={mobile}
            toggle={() => setCollapsed(!collapsed)}
            close={() => setMobile(false)}
          />
          <main className="bc-workspace">{children}</main>
        </div>
      )}
      <Footer />
    </>
  );
}
