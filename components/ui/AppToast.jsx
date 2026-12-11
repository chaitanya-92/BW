"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";

// Munnicato-style notification surface, anchored below the actual navbar.
export default function AppToast() {
  const [toast, setToast] = useState(null);
  const [paused, setPaused] = useState(false);
  const ref = useRef(null);
  const sequence = useRef(0);
  const path = usePathname();
  const reduced = useReducedMotion();
  useEffect(() => {
    function receive(event) {
      const { message, kind } = event.detail || {};
      if (!message) return;
      setPaused(false);
      setToast({ message, kind, id: ++sequence.current });
    }
    window.addEventListener("bc:toast", receive);
    return () => window.removeEventListener("bc:toast", receive);
  }, []);
  useLayoutEffect(() => {
    const bar = document.querySelector(
      ".bc-topbar, .ml-floating-header .ml-header-inner, .bc-workspace-header, .bc-auth-header",
    );
    const align = () => {
      if (ref.current)
        ref.current.style.top =
          Math.max(8, Math.ceil(bar?.getBoundingClientRect().bottom || 0) + 8) + "px";
    };
    align();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(align) : null;
    if (bar) observer?.observe(bar);
    window.addEventListener("resize", align);
    window.addEventListener("scroll", align, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", align);
      window.removeEventListener("scroll", align);
    };
  }, [path, toast?.id]);
  useEffect(() => {
    if (!toast || paused) return;
    const timer = setTimeout(() => setToast(null), toast.kind === "error" ? 6500 : 3500);
    return () => clearTimeout(timer);
  }, [toast, paused]);
  const Icon = toast?.kind === "error" ? CircleAlert : toast?.kind === "info" ? Info : CheckCircle2;
  return (
    <div ref={ref} className="bc-toast-container" data-testid="app-toast-container">
      <AnimatePresence initial={false}>
        {toast && (
          <motion.div
            key={toast.id}
            className={"bc-toast bc-toast-" + toast.kind}
            role={toast.kind === "error" ? "alert" : "status"}
            initial={reduced ? false : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -5, scale: 0.98 }}
            transition={{ duration: reduced ? 0 : 0.18, ease: [0.2, 0.75, 0.25, 1] }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
            }}
          >
            <Icon size={18} aria-hidden="true" className="bc-toast-icon" />
            <span>{toast.message}</span>
            <button
              className="btn btn-ghost btn-square btn-sm"
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
