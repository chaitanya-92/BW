import { motion, useReducedMotion } from "motion/react";

export default function FeaturePreview({ item }) {
  const reduced = useReducedMotion();
  return (
    <div className="bc-feature-preview" aria-label={item.detail}>
      <span className="bc-mini-label">{item.detail}</span>
      <strong>{item.value}</strong>
      <div className="bc-preview-bars" aria-hidden="true">
        {[44, 62, 51, 80, 67, 93].map((value, index) => (
          <motion.i
            key={index}
            initial={false}
            animate={{ height: value + "%" }}
            transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : index * 0.04 }}
          />
        ))}
      </div>
      <span className="bc-mini-label">Illustrative interface</span>
    </div>
  );
}
