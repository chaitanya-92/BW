"use client";
import { notify } from "../ui/toast";
import { PageLoader, ConfirmDialog } from "../ui/Feedback";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useId, useRef, useState } from "react";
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
  PanelBottom,
} from "lucide-react";
import { groups, items } from "./navigation";
import ActionMenu from "../ui/ActionMenu";
import ProfileAvatar from "../ui/ProfileAvatar";
import { api, clearGuestResult } from "./api";
import DockNavigation from "../reactbits/DockNavigation";
import {
  SlidingIndicator,
  MovingHoverSurface,
  useMovingHoverTarget,
  WorkspaceEntrance,
} from "../motion/PremiumMotion";
import { StudioMotionProvider, useStudioMotion } from "../motion/StudioMotionPolicy.jsx";

function NavigationLinks({ path, collapsed, close, admin = false, signedIn = false }) {
  const id = useId();
  const router = useRouter();
  const [hovered, setHovered] = useState(null);
  const nav = useRef(null);
  const visible = groups
    .filter((group) =>
      admin ? group.label === "Administration" : group.label !== "Administration",
    )
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !signedIn || item.href !== "/login"),
    }));
  const target = useMovingHoverTarget(
    nav,
    JSON.stringify([hovered, path, collapsed, admin, signedIn]),
  );
  useEffect(() => {
    setHovered(null);
  }, [path, collapsed]);

  return (
    <LayoutGroup id={"borrower-sidebar-" + id}>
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
                scroll={false}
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
  const sessionScope = auth ? "auth" : "workspace";
  const latestPath = useRef(path);
  latestPath.current = path;
  const contentRef = useRef(null);
  const title = items.find((item) => item.href === path)?.label || "Workspace";
  const openDrawer = () => drawer.current?.showModal();
  const closeDrawer = () => drawer.current?.close();
  const [mobile, setMobile] = useState(false);
  const [user, setUser] = useState(null);
  const [session, setSession] = useState({ path: "", state: "loading" });
  const [retry, setRetry] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  useEffect(() => {
    let live = true;
    setSession({ path: sessionScope, state: "loading" });
    api("me")
      .then((value) => {
        if (!live) return;
        if (!value?.id) {
          setUser(null);
          setSession({ path: sessionScope, state: "guest" });
          if (!auth)
            router.replace(
              "/login?next=" + encodeURIComponent(latestPath.current + window.location.search),
            );
          return;
        }
        setUser(value);
        setSession({ path: sessionScope, state: "ready" });
        if (auth) router.replace("/dashboard");
      })
      .catch((e) => {
        if (!live) return;
        setUser(null);
        if (e.status === 401 || e.status === 403) {
          setSession({ path: sessionScope, state: "guest" });
          if (!auth) {
            const next = latestPath.current + window.location.search;
            router.replace("/login?next=" + encodeURIComponent(next));
          }
        } else setSession({ path: sessionScope, state: "error" });
      });
    return () => {
      live = false;
    };
  }, [sessionScope, retry]);
  useEffect(() => {
    if (auth || session.state !== "ready") return;
    if (path.startsWith("/admin") && !user?.isStaff) {
      notify("Administrator access is required.", "error");
      router.replace("/dashboard");
    }
  }, [path, auth, session.state, user?.isStaff, router]);
  useEffect(() => {
    if (auth) return;
    function expired() {
      clearGuestResult();
      setUser(null);
      setSession({ path: "workspace", state: "guest" });
      router.replace(
        "/login?next=" + encodeURIComponent(latestPath.current + window.location.search),
      );
    }
    window.addEventListener("bc:session-expired", expired);
    return () => window.removeEventListener("bc:session-expired", expired);
  }, [auth, router]);
  useLayoutEffect(() => {
    if (contentRef.current) contentRef.current.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [path]);

  useEffect(() => {
    if (
      path === "/dashboard" &&
      new URLSearchParams(window.location.search).get("google") === "success"
    ) {
      clearGuestResult();
      notify("Signed in with Google.");
      window.history.replaceState(null, "", "/dashboard");
    }
  }, [path]);
  async function signOut() {
    setSigningOut(true);
    try {
      await api("logout", { method: "POST" });
      notify("Signed out successfully.");
      clearGuestResult();
      setUser(null);
      setSession({ path: "workspace", state: "guest" });
      setConfirmLogout(false);
      router.replace("/login");
      router.refresh();
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setSigningOut(false);
    }
  }
  useEffect(() => {
    closeDrawer();
  }, [path]);
  const admin = Boolean(user?.isStaff && path.startsWith("/admin"));
  if (admin) mode = "sidebar";
  const profileItems = [
    ...(user?.isStaff
      ? [
          {
            icon: Settings2,
            label: admin ? "Borrower workspace" : "Administration workspace",
            onClick: () => router.push(admin ? "/dashboard" : "/admin"),
          },
        ]
      : []),
    {
      icon: LogIn,
      label: user ? "Sign out" : "Sign in",
      onClick: user ? () => setConfirmLogout(true) : () => router.push("/login"),
    },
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

  if (!auth && (session.path !== sessionScope || session.state !== "ready" || !user))
    return (
      <div className="bc-session-screen">
        {session.path === sessionScope && session.state === "error" ? (
          <section className="bc-panel">
            <h2>Unable to check your session</h2>
            <p>Please check the backend connection and retry.</p>
            <button className="btn btn-primary" onClick={() => setRetry((v) => v + 1)}>
              Try again
            </button>
            <Link className="btn btn-ghost" href="/login">
              Sign in
            </Link>
          </section>
        ) : (
          <PageLoader
            branded
            label={session.state === "guest" ? "Taking you to sign in…" : "Checking your session…"}
          />
        )}
      </div>
    );
  if (auth)
    return (
      <div className="bc-auth-shell">
        <header className="bc-auth-header">
          <Brand />
          <Link href="/" className="btn btn-ghost btn-sm">
            <ArrowRight size={15} className="rotate-180" /> Back to home
          </Link>
        </header>
        <main className="bc-auth-main">{children}</main>
        <footer className="bc-auth-shell-footer">
          Borrower's Copilot · Educational decision support
        </footer>
      </div>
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
          <ActionMenu
            label="Open profile"
            menuLabel="Profile"
            semanticMenu
            resetKey={path}
            minWidth={248}
            triggerClassName="bc-profile-trigger"
            trigger={() => <ProfileAvatar person={{ name: user?.name || "Guest" }} />}
            header={
              <div className="bc-profile-identity">
                <ProfileAvatar
                  person={{ name: user?.name || "Guest" }}
                  className="profile-identity-avatar"
                />
                <div>
                  <strong>{user?.name || "Guest workspace"}</strong>
                  <p>{user?.email || "Not signed in"}</p>
                </div>
              </div>
            }
            items={profileItems}
          />
        </div>
      </header>
      {mode === "sidebar" && (
        <aside
          id="desktop-workspace-navigation"
          aria-label="Workspace navigation"
          className={"bc-sidebar" + (collapsed ? " collapsed" : "")}
        >
          <div className="bc-sidebar-brand">
            <Brand />
          </div>
          <NavigationLinks
            path={path}
            collapsed={collapsed}
            close={() => {}}
            admin={admin}
            signedIn={Boolean(user)}
          />
        </aside>
      )}
      <main ref={contentRef} className="bc-workspace" id="borrower-workspace">
        <WorkspaceEntrance
          key={path}
          intensity={intensity}
          mode="navigation"
          className="bc-workspace-page"
        >
          {path.startsWith("/admin") && !user?.isStaff ? (
            <PageLoader label="Returning to your workspace…" />
          ) : (
            children
          )}
        </WorkspaceEntrance>
      </main>
      {mode === "dock" && (
        <DockNavigation
          view={path}
          navigate={(href) => router.push(href)}
          intensity={intensity}
          showLabels={labels}
        />
      )}
      <ConfirmDialog
        open={confirmLogout}
        title="Sign out?"
        description="Your saved assessments remain in your account."
        confirmLabel="Sign out"
        busy={signingOut}
        onCancel={() => setConfirmLogout(false)}
        onConfirm={signOut}
      />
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
          <NavigationLinks
            path={path}
            collapsed={false}
            close={closeDrawer}
            admin={admin}
            signedIn={Boolean(user)}
          />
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
    function apply(event) {
      const prefs = event.detail;
      setMode(prefs.mode === "dock" ? "dock" : "sidebar");
      setIntensity(prefs.intensity);
      setLabels(prefs.labels);
    }
    window.addEventListener("bc:appearance", apply);
    return () => window.removeEventListener("bc:appearance", apply);
  }, []);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("bc-workspace-appearance") || "{}");
      if (stored.mode === "dock") setMode("dock");
      if (typeof stored.intensity === "number" && stored.intensity >= 0 && stored.intensity <= 100)
        setIntensity(stored.intensity);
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
