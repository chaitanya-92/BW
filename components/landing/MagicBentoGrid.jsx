"use client";
import React, { useRef, useState, useEffect } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import { SlidingIndicator } from "../motion/PremiumMotion.jsx";
import FeaturePreview from "./FeaturePreview.jsx";

export default function MagicBentoGrid({ items, onOpenDestination }) {
  const track = useRef(null),
    [active, setActive] = useState(0);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const left = el.scrollLeft + el.clientWidth / 2;
      let nearest = 0,
        distance = Infinity;
      for (let i = 0; i < el.children.length; i++) {
        const d = Math.abs(el.children[i].offsetLeft + el.children[i].offsetWidth / 2 - left);
        if (d < distance) {
          distance = d;
          nearest = i;
        }
      }
      setActive(nearest);
    };
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    el.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    return () => {
      el.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  function move(direction) {
    const el = track.current;
    if (!el) return;
    const next = el.children[Math.max(0, Math.min(el.children.length - 1, active + direction))];
    if (!next) return;
    el.scrollTo({
      left: next.offsetLeft + next.offsetWidth / 2 - el.clientWidth / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div
      className="ml-native-carousel"
      aria-label="Explore platform features"
      aria-roledescription="carousel"
    >
      <div className="ml-carousel-toolbar">
        <span>Explore {items.length} borrowing tools</span>
        <div className="muni-action-group">
          <button
            type="button"
            className="btn btn-outline btn-sm btn-square"
            aria-label="Previous features"
            onClick={() => move(-1)}
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            aria-label="Next features"
            onClick={() => move(1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
      <LayoutGroup id="landing-feature-selection">
        <motion.div
          layoutScroll
          className="ml-native-track"
          ref={track}
          tabIndex={0}
          aria-label="Swipe or scroll horizontally to browse features"
        >
          {items.map((item, i) => (
            <button
              key={item.destination}
              type="button"
              className={"ml-native-card" + (i === active ? " is-current" : "")}
              onClick={() => onOpenDestination(item.destination)}
            >
              <SlidingIndicator
                active={i === active}
                hovered={false}
                className="ml-carousel-indicator"
                radius={16}
              />
              <span className="ml-bento-top">
                <span>{item.label}</span>
                <item.icon size={18} />
              </span>
              <FeaturePreview item={item} />
              <strong>{item.heading}</strong>
              <span className="ml-native-description">{item.text}</span>
              <span className="ml-native-link">
                Explore <ArrowUpRight size={14} />
              </span>
            </button>
          ))}
        </motion.div>
      </LayoutGroup>
      <span className="ml-ring-hint">Swipe or scroll horizontally to explore all features.</span>
    </div>
  );
}
