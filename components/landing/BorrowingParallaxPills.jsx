"use client";
import { useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowUpRight, Target } from "lucide-react";
import Link from "next/link";
import { concepts } from "./landing-data";

// Adapted from Munnicato's SpeakingParallaxPills; borrowing-specific content.
function Pill({ item, index, selected, onSelect, x, y, reduced }) {
  const shiftX = useTransform(x, (v) => (reduced ? 0 : v * item.depth));
  const shiftY = useTransform(y, (v) => (reduced ? 0 : v * item.depth));
  return (
    <motion.button
      type="button"
      className={"btn bc-parallax-pill" + (selected ? " is-selected" : "")}
      aria-pressed={selected}
      onClick={onSelect}
      style={{ x: shiftX, y: shiftY, rotate: reduced ? 0 : item.angle }}
      initial={reduced ? false : { opacity: 0, scale: 0.8 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : index * 0.08 }}
      whileHover={reduced ? undefined : { scale: 1.065 }}
    >
      {item.title}
    </motion.button>
  );
}

export default function BorrowingParallaxPills() {
  const reduced = useReducedMotion();
  const mx = useMotionValue(0),
    my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 75, damping: 18, mass: 0.65 });
  const y = useSpring(my, { stiffness: 75, damping: 18, mass: 0.65 });
  const [selected, setSelected] = useState(0);
  const current = concepts[selected];
  return (
    <div className="bc-panel bc-parallax-widget">
      <div className="bc-mini-label flex items-center gap-2">
        <Target size={15} /> BORROWING CONCEPTS · SELECT ANY
      </div>
      <div
        className="bc-parallax-stage"
        onPointerMove={(e) => {
          if (reduced || e.pointerType === "touch") return;
          const r = e.currentTarget.getBoundingClientRect();
          mx.set(((e.clientX - r.left) / r.width - 0.5) * 74);
          my.set(((e.clientY - r.top) / r.height - 0.5) * 56);
        }}
        onPointerLeave={() => {
          mx.set(0);
          my.set(0);
        }}
      >
        {concepts.map((item, index) => (
          <Pill
            key={item.title}
            item={item}
            index={index}
            selected={index === selected}
            onSelect={() => setSelected(index)}
            x={x}
            y={y}
            reduced={reduced}
          />
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          className="bc-parallax-detail"
          key={current.title}
          initial={reduced ? false : { opacity: 0, y: 9 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -8 }}
        >
          <span className="bc-mini-label">
            {current.short} · 0{selected + 1} / 06
          </span>
          <h3>{current.title}</h3>
          <p>{current.detail}</p>
          <p className="text-xs mt-2">{current.practice}</p>
        </motion.div>
      </AnimatePresence>
      <Link href="/calculator" className="btn btn-outline btn-sm mt-3">
        Explore calculator <ArrowUpRight size={14} />
      </Link>
    </div>
  );
}
