"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";

// Lightweight Motion adaptations of the React Bits Split Text and Animated Content
// reveal patterns. Keep text accessible and avoid a separate GSAP dependency.
export function SplitText({ text, className = "", delay = 0, stagger = 0.085 }) {
  const reduced = useReducedMotion();
  const words = text.split(" ");
  return (
    <span className={"ml-split-text " + className} role="text" aria-label={text}>
      {words.map((word, index) => (
        <React.Fragment key={index}>
          <motion.span
            className="ml-split-word"
            aria-hidden="true"
            initial={reduced ? false : { opacity: 0, y: "0.7em", filter: "blur(7px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{
              duration: reduced ? 0 : 0.7,
              ease: [0.16, 1, 0.3, 1],
              delay: reduced ? 0 : delay + index * stagger,
            }}
          >
            {word}
          </motion.span>
          {index !== words.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </span>
  );
}

export function AnimatedContent({ children, className = "", delay = 0, amount = 0.18 }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{
        duration: reduced ? 0 : 0.65,
        delay: reduced ? 0 : delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
