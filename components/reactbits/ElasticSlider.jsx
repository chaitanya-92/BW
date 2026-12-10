"use client";

/**
 * Accessible adaptation of React Bits Elastic Slider:
 * https://reactbits.dev/components/elastic-slider
 * Reuses Motion, with a real native input range for keyboard and screen reader access.
 */
import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { SlidersHorizontal, Sparkles } from "lucide-react";

export default function ElasticSlider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 5,
  label = "Motion intensity",
  disabled = false,
}) {
  const reduced = useReducedMotion();
  const progress = max === min ? 0 : ((value - min) / (max - min)) * 100;
  return (
    <div className="reactbits-elastic-slider">
      <div className="reactbits-elastic-heading">
        <label
          htmlFor="munnicato-motion-intensity"
          className="flex items-center gap-2 font-semibold text-xs"
        >
          <SlidersHorizontal size={15} aria-hidden="true" /> {label}
        </label>
        <output
          htmlFor="munnicato-motion-intensity"
          className="badge badge-outline badge-sm tabular-nums"
        >
          {value}%
        </output>
      </div>
      <div className="reactbits-elastic-track">
        <Sparkles size={15} aria-hidden="true" />
        <motion.div
          className="reactbits-elastic-groove"
          whileHover={!reduced && !disabled ? { scaleY: 1.16 } : undefined}
          transition={{ type: "spring", stiffness: 380, damping: 24 }}
          style={{ "--progress": progress + "%" }}
        >
          <input
            id="munnicato-motion-intensity"
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            disabled={disabled}
            onChange={(event) => onChange(Number(event.target.value))}
            aria-valuetext={value === 0 ? "Animations off" : value + " percent"}
            className="range range-primary range-xs"
          />
        </motion.div>
        <span className="text-[11px] font-medium tabular-nums">{max}%</span>
      </div>
      <p className="text-xs text-base-content/60 mt-2">
        Adjust the dock magnification and decorative motion. Zero disables hover enlargement.
        Reduced-motion device settings always take priority.
      </p>
    </div>
  );
}
