"use client";
/**
 * Motion-light adaptation of the React Bits Dock interaction.
 * https://reactbits.dev/components/dock
 *
 * Uses the app's existing motion dependency; no canvas, RAF loop, or
 * extra UI package. Pointer proximity updates MotionValues without
 * re-rendering the navigation or its buttons.
 */
import React, { useId, useRef, useState } from "react";
import {
  LayoutGroup,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { SlidingIndicator } from "../motion/PremiumMotion.jsx";
import { items } from "../workspace/navigation.js";
import { useRouter } from "next/navigation";

function DockItem({ entry, pointer, selected, navigate, intensity, showLabels, hovered, onHover }) {
  const router = useRouter();
  const buttonRef = useRef(null);
  const reduce = useReducedMotion();
  const scaleTarget = useTransform(pointer, (x) => {
    if (reduce || intensity === 0 || !Number.isFinite(x) || !buttonRef.current) return 1;
    const bounds = buttonRef.current.getBoundingClientRect();
    const distance = Math.abs(x - (bounds.left + bounds.width / 2));
    const proximity = Math.max(0, 1 - distance / 110);
    return 1 + proximity * 0.45 * (intensity / 100);
  });
  const scale = useSpring(scaleTarget, { stiffness: 300, damping: 24, mass: 0.22 });
  const Icon = entry.icon;
  return (
    <motion.button
      ref={buttonRef}
      type="button"
      className={
        "btn btn-ghost btn-square reactbits-dock-item motion-pill-item" +
        (selected ? " is-current" : "")
      }
      style={{ scale }}
      aria-label={entry.label}
      aria-current={selected ? "page" : undefined}
      data-label={showLabels ? entry.label : undefined}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") onHover(entry.id);
      }}
      onPointerDown={() => router.prefetch(entry.id)}
      onFocus={() => onHover(entry.id)}
      onBlur={() => onHover(null)}
      onClick={() => navigate(entry.id)}
    >
      <SlidingIndicator active={selected} hovered={hovered === entry.id} rounded={false} />
      <span className="motion-pill-content">
        <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
      </span>
      {selected && <span className="reactbits-dock-active-dot" aria-hidden="true" />}
    </motion.button>
  );
}

export default function DockNavigation({ view, navigate, intensity = 70, showLabels = true }) {
  const entries = items
    .filter(
      (item) =>
        !item.href.startsWith("/admin") &&
        ([
          "/dashboard",
          "/assessment",
          "/results",
          "/calculator",
          "/offers",
          "/history",
          "/settings",
        ].includes(item.href) ||
          item.href === view),
    )
    .map((item) => ({ ...item, id: item.href }));
  const selectedRoot = view;
  const pointer = useMotionValue(Number.POSITIVE_INFINITY);
  const groupId = useId();
  const [hovered, setHovered] = useState(null);
  return (
    <LayoutGroup id={"dock-" + groupId}>
      <div
        className={
          "reactbits-dock-wrap hidden md:flex" + (view === "/settings" ? " is-settings" : "")
        }
        data-testid="workspace-dock"
      >
        <nav
          aria-label="Dock navigation"
          className="reactbits-dock"
          onPointerMove={(event) => {
            if (event.pointerType !== "touch") pointer.set(event.clientX);
          }}
          onPointerLeave={() => {
            pointer.set(Number.POSITIVE_INFINITY);
            setHovered(null);
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              pointer.set(Number.POSITIVE_INFINITY);
          }}
        >
          {entries.map((entry) => (
            <DockItem
              key={entry.id}
              entry={entry}
              pointer={pointer}
              selected={selectedRoot === entry.id}
              navigate={navigate}
              intensity={intensity}
              showLabels={showLabels}
              hovered={hovered}
              onHover={setHovered}
            />
          ))}
        </nav>
      </div>
    </LayoutGroup>
  );
}
