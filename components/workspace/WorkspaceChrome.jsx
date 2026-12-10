"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import {
  ArrowRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  Eye,
  BookOpen,
  LogIn,
  UserRound,
  X,
  Search,
  PanelBottom,
} from "lucide-react";
import { groups, items } from "./navigation";
import ActionMenu from "../ui/ActionMenu";
import SelectControl from "../ui/SelectControl";
import SearchField from "../ui/SearchField";
import ProfileAvatar from "../ui/ProfileAvatar";
import DockNavigation from "../reactbits/DockNavigation";
import {
  SlidingIndicator,
  MovingHoverSurface,
  useMovingHoverTarget,
  WorkspaceEntrance,
} from "../motion/PremiumMotion";
import { StudioMotionProvider, useStudioMotion } from "../motion/StudioMotionPolicy.jsx";

function NavigationLinks({ path, collapsed, close }) {
  const id = useId();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [hovered, setHovered] = useState(null);
  const nav = useRef(null);
  const visible = groups
    .filter((group) => collapsed || category === "all" || category === group.label)
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => collapsed || item.label.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    }))
    .filter((group) => group.items.length);
  const target = useMovingHoverTarget(
    nav,
    JSON.stringify([hovered, path, collapsed, category, query]),
  );
  useEffect(() => {
    setHovered(null);
    if (collapsed) {
      setCategory("all");
      setQuery("");
    }
  }, [path, collapsed]);

  return (
    <LayoutGroup id={"borrower-sidebar-" + id}>
      {!collapsed && (
        <div className="bc-sidebar-search">
          <SelectControl
            label="Navigation category"
            size="small"
            value={category}
            options={[
              { value: "all", label: "All sections" },
              ...groups.map((group) => ({ value: group.label, label: group.label })),
            ]}
            onChange={setCategory}
          />
          <SearchField
            label="Search navigation"
            placeholder="Search sections…"
            value={query}
            onChange={setQuery}
          />
        </div>
      )}
      <motion.nav
        layoutScroll
        ref={nav}
        className="bc-sidebar-scroll"
        aria-label="Main navigation"
        onPointerLeave={() => setHovered(null)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHovered(null);
        }}
      >
        <MovingHoverSurface target={target} className="bc-sidebar-moving-hover" />
        {visible.map((group) => (
          <section key={group.label} aria-label={group.label}>
            {collapsed ? (
              <div className="bc-nav-divider" />
            ) : (
              <h2 className="bc-group-title">{group.label}</h2>
            )}
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                aria-current={path === item.href ? "page" : undefined}
                data-motion-hover={hovered === item.href && path !== item.href}
                className={"bc-side-link motion-pill-item" + (path === item.href ? " active" : "")}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch") setHovered(item.href);
                }}
                onPointerDown={() => router.prefetch(item.href)}
                onFocus={() => setHovered(item.href)}
                onClick={close}
              >
                <SlidingIndicator active={path === item.href} rounded={collapsed} radius={9} />
                <span className="motion-pill-content">
                  <item.icon size={18} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{item.label}</span>}
                </span>
              </Link>
            ))}
          </section>
        ))}
        {!visible.length && (
          <div className="muni-empty-state">
            <Search size={18} />
            <p>No matching sections</p>
            <button
              className="btn btn-ghost btn-xs"
              onClick={() => {
                setQuery("");
                setCategory("all");
              }}
            >
              Clear search
            </button>
          </div>
        )}
      </motion.nav>
    </LayoutGroup>
  );
}

function Chrome({
  children,
  Brand,
  Footer,
  mode,
  setMode,
  intensity,
  setIntensity,
  labels,
  setLabels,
}) {
  const path = usePathname();
  const router = useRouter();
  const policy = useStudioMotion();
  const [collapsed, setCollapsed] = useState(false);
  const drawer = useRef(null);
  const auth = path === "/login" || path === "/register";
  const title = items.find((item) => item.href === path)?.label || "Workspace";
  const openDrawer = () => drawer.current?.showModal();
  const closeDrawer = () => drawer.current?.close();
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    closeDrawer();
  }, [path]);
  const profileItems = [
    { icon: LogIn, label: "Sign in", onClick: () => router.push("/login") },
    { icon: BookOpen, label: "User guide & walkthrough", onClick: () => router.push("/#workflow") },
    { icon: Settings2, label: "Settings", onClick: () => router.push("/settings") },
    {
      icon: PanelBottom,
      label: mode === "sidebar" ? "Switch to dock navigation" : "Switch to sidebar navigation",
      onClick: () => setMode(mode === "sidebar" ? "dock" : "sidebar"),
    },
    {
      icon: Eye,
      label: intensity === 0 ? "Enable animations" : "Reduce animations",
      onClick: () => setIntensity(intensity === 0 ? 70 : 0),
    },
  ];

  if (auth)
    return (
      <>
        <header className="bc-workspace-header">
          <div className="bc-header-inner">
            <Brand />
            <Link href="/dashboard" className="btn btn-outline btn-sm">
              Workspace
            </Link>
          </div>
        </header>
        <main>{children}</main>
        <Footer />
      </>
    );

  return (
    <div
      className={
        "bc-workspace-chrome" +
        (mode === "dock" ? " bc-mode-dock" : collapsed ? " bc-mode-collapsed" : "")
      }
      style={policy.css}
      data-studio-motion={policy.disabled ? "off" : "on"}
    >
      <header className="bc-workspace-header bc-topbar" aria-label="Workspace header">
        <div className="bc-topbar-location">
          <button
            type="button"
            className="btn btn-ghost btn-square btn-sm bc-mobile-toggle"
            aria-label="Open navigation sidebar"
            aria-expanded={mobile}
            onClick={() => {
              openDrawer();
              setMobile(true);
            }}
          >
            <Menu size={18} />
          </button>
          {mode === "sidebar" && (
            <button
              type="button"
              className="bc-topbar-toggle btn btn-ghost btn-square btn-sm"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              aria-controls="desktop-workspace-navigation"
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
          )}
          <Link href="/" className="bc-breadcrumb-brand">
            Borrower's Copilot
          </Link>
          <span className="bc-breadcrumb-divider" aria-hidden="true">
            /
          </span>
          <span className="bc-breadcrumb-page">{title}</span>
        </div>
        <div className="bc-topbar-account">
          <span className="bc-guest-label">Guest workspace</span>
          <ActionMenu
            label="Open profile"
            menuLabel="Profile"
            semanticMenu
            resetKey={path}
            minWidth={248}
            triggerClassName="bc-profile-trigger"
            trigger={() => <ProfileAvatar person={{ name: "Guest" }} />}
            header={
              <div className="bc-profile-identity">
                <ProfileAvatar person={{ name: "Guest" }} className="profile-identity-avatar" />
                <div>
                  <strong>Guest workspace</strong>
                  <p>Account not connected</p>
                </div>
              </div>
            }
            items={profileItems}
          />
        </div>
      </header>
      <div className="bc-shell">
        {mode === "sidebar" && (
          <aside
            id="desktop-workspace-navigation"
            aria-label="Workspace navigation"
            className={"bc-sidebar" + (collapsed ? " collapsed" : "")}
          >
            <div className="bc-sidebar-brand">
              <Brand />
            </div>
            <NavigationLinks path={path} collapsed={collapsed} close={() => {}} />
          </aside>
        )}
        <main className="bc-workspace" id="borrower-workspace">
          <WorkspaceEntrance
            key={path}
            intensity={intensity}
            mode="navigation"
            className="bc-workspace-page"
          >
            {children}
          </WorkspaceEntrance>
        </main>
      </div>
      {mode === "dock" && (
        <DockNavigation
          view={path}
          navigate={(href) => router.push(href)}
          intensity={intensity}
          showLabels={labels}
        />
      )}
      <dialog
        ref={drawer}
        className="bc-mobile-drawer"
        aria-label="Mobile navigation"
        onClose={() => setMobile(false)}
        onClick={(event) => {
          if (event.target === drawer.current) closeDrawer();
        }}
      >
        <div className="bc-mobile-drawer-content">
          <div className="bc-mobile-drawer-header">
            <Brand />
            <button
              className="btn btn-ghost btn-sm btn-square"
              aria-label="Close sidebar"
              onClick={closeDrawer}
            >
              <X size={18} />
            </button>
          </div>
          <NavigationLinks path={path} collapsed={false} close={closeDrawer} />
        </div>
      </dialog>
    </div>
  );
}

export default function WorkspaceChrome({ children, Brand, Footer }) {
  const [mode, setMode] = useState("sidebar");
  const [intensity, setIntensity] = useState(70);
  const [labels, setLabels] = useState(true);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("bc-workspace-appearance") || "{}");
      if (stored.mode === "dock") setMode("dock");
      if (stored.intensity === 0) setIntensity(0);
      if (stored.labels === false) setLabels(false);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(
          "bc-workspace-appearance",
          JSON.stringify({ mode, intensity, labels }),
        );
      } catch {}
  }, [ready, mode, intensity, labels]);
  return (
    <StudioMotionProvider intensity={intensity}>
      <Chrome
        {...{ children, Brand, Footer, mode, setMode, intensity, setIntensity, labels, setLabels }}
      />
    </StudioMotionProvider>
  );
}
