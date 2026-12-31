"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Accessible height/opacity accordion that keeps the region `id` mounted in the DOM
 * even when collapsed so `aria-controls` references are always valid.
 */
export default function Accordion({
  id,
  labelledBy,
  isOpen = false,
  className = "",
  children,
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      id={id}
      role="region"
      aria-labelledby={labelledBy}
      aria-hidden={!isOpen}
      initial={false}
      animate={{
        height: isOpen ? "auto" : 0,
        opacity: isOpen ? 1 : 0,
      }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : {
              height: { duration: 0.28, ease: [0.16, 1, 0.3, 1] },
              opacity: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
            }
      }
      style={{
        overflow: "hidden",
        visibility: isOpen ? "visible" : "hidden",
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
