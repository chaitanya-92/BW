import React, { memo, useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { Brand } from "../shell";
import { AnimatedNavGroup } from "../motion/PremiumMotion.jsx";
const landingLinks = [
  { value: "features", label: "Features" },
  { value: "workflow", label: "How it works" },
  { value: "demo", label: "Demo" },
  { value: "faq", label: "FAQs" },
];

function LandingHeader({ scrollTo }) {
  const reduced = useReducedMotion();
  const [navCompact, setNavCompact] = useState(false);
  const [activeSection, setActiveSection] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);
  useEffect(() => {
    // Scroll spy is derived from current document geometry, not button click state.
    // It also responds to browser scroll restoration and keyboard navigation.
    let raf = 0;
    const update = () => {
      raf = 0;
      const scroll = window.scrollY;
      setNavCompact((old) => (scroll >= 24 ? true : scroll <= 8 ? false : old));
      if (!window.matchMedia("(min-width: 981px)").matches) return;
      let current = null,
        nearest = -Infinity;
      for (const item of landingLinks) {
        const top = document.getElementById(item.value)?.getBoundingClientRect().top;
        if (typeof top === "number" && top <= 185 && top > nearest) {
          nearest = top;
          current = item.value;
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current));
    };
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  const scrollFromMobile = (target) => {
    setMobileMenuOpen(false);
    scrollTo(target);
  };
  return (
    <header className={"ml-header ml-floating-header" + (navCompact ? " is-compact" : "")}>
      <div className="ml-header-inner">
        <div className="ml-brand">
          <Brand />
        </div>
        <AnimatedNavGroup
          className="ml-nav ml-pill-navigation"
          ariaLabel="Website navigation"
          indicatorStyle="underline"
          items={landingLinks}
          value={activeSection}
          onChange={scrollTo}
          itemClassName="btn btn-ghost btn-sm"
        />
        <button
          type="button"
          className="ml-mobile-menu-toggle"
          aria-controls="landing-mobile-nav"
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
        {mobileMenuOpen ? (
          <nav
            id="landing-mobile-nav"
            className="ml-mobile-menu"
            aria-label="Mobile website navigation"
          >
            {landingLinks.map(({ label, value: id }) => (
              <button key={id} type="button" onClick={() => scrollFromMobile(id)}>
                {label}
              </button>
            ))}
          </nav>
        ) : null}
        <Link href="/dashboard" className="btn btn-primary ml-header-cta">
          Open workspace <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
export default memo(LandingHeader);
