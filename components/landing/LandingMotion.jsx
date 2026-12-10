"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  LazyMotion,
  domAnimation,
  m,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
export const landingMotion = {
  duration: 0.48,
  ease: [0.22, 1, 0.36, 1],
  stagger: 0.085,
  distance: 14,
  viewport: { once: true, amount: 0.15 },
};
export function LandingMotion({ children }) {
  return <LazyMotion features={domAnimation}>{children}</LazyMotion>;
}
export function useLandingReveal(kind = "up", delay = 0) {
  const reduced = useReducedMotion();
  const compact =
    typeof window !== "undefined" &&
    (window.matchMedia("(pointer: coarse)").matches ||
      navigator.connection?.saveData ||
      (navigator.hardwareConcurrency || 8) <= 4);
  const distance = compact ? 6 : landingMotion.distance;
  const start =
    kind === "left"
      ? { x: -distance }
      : kind === "right"
        ? { x: distance }
        : kind === "scale"
          ? { scale: 0.98 }
          : kind === "mask"
            ? { y: distance }
            : { y: distance };
  return {
    initial: reduced ? false : { opacity: 1, ...start },
    whileInView: { opacity: 1, x: 0, y: 0, scale: 1 },
    viewport: landingMotion.viewport,
    transition: {
      duration: reduced ? 0 : compact ? 0.25 : landingMotion.duration,
      delay: reduced ? 0 : compact ? delay * 0.35 : delay,
      ease: landingMotion.ease,
    },
  };
}
export function Reveal({ as = "div", kind = "up", delay = 0, children, ...props }) {
  const Tag = m[as] || m.div;
  const reveal = useLandingReveal(kind, delay);
  return (
    <Tag {...props} {...reveal}>
      {children}
    </Tag>
  );
}
export function MaskedText(props) {
  return <Reveal kind="mask" {...props} />;
}
export function ScaleReveal(props) {
  return <Reveal kind="scale" {...props} />;
}
export function ImageReveal(props) {
  return <Reveal kind="mask" {...props} />;
}
export function Stagger({ children, as = "div", delay = 0, ...props }) {
  const Tag = as;
  return (
    <Tag {...props}>
      {React.Children.map(children, (child, i) => (
        <Reveal delay={delay + Math.min(i, 5) * landingMotion.stagger}>{child}</Reveal>
      ))}
    </Tag>
  );
}
export function AnimatedStatistic({ children, ...props }) {
  return <ScaleReveal {...props}>{children}</ScaleReveal>;
}

/** Modes: once = permanent entrance; reversible = decorative scroll progress;
 * replay = demo lifecycle with a full-exit/partial-entry hysteresis threshold. */
export const ANIMATION_MODES = Object.freeze({
  once: "once",
  reversible: "reversible",
  replay: "replay",
});
export function useReplayViewport(ref, enabled = true) {
  const reduced = useReducedMotion(),
    [state, setState] = useState({ visible: false, cycle: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || reduced) return;
    if (typeof IntersectionObserver === "undefined") {
      setState((s) => ({ ...s, visible: true }));
      return;
    }
    let armed = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio === 0) {
          armed = true;
          setState((s) => (s.visible ? { ...s, visible: false } : s));
          return;
        }
        if (armed && entry.intersectionRatio >= 0.2) {
          armed = false;
          setState((s) => ({ visible: true, cycle: s.cycle + 1 }));
        }
      },
      { threshold: [0, 0.2] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, enabled, reduced]);
  return { visible: enabled && !reduced && state.visible, cycle: state.cycle };
}
export function ReversibleReveal({ children, className = "", ...props }) {
  const ref = useRef(null),
    reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 0.25, 0.75, 1], [0.985, 1, 1, 0.985]);
  return (
    <m.div ref={ref} className={className} {...props} style={{ scale: reduced ? 1 : scale }}>
      {children}
    </m.div>
  );
}
