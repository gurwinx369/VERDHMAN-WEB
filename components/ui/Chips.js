"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/cn";

const PILL_SPRING = { type: "spring", stiffness: 500, damping: 40 };

export default function Chips({ chips, activeChip, onChange, layoutId }) {
  return (
    <motion.div
      layoutScroll
      className="flex gap-2 overflow-x-auto no-scrollbar py-1"
    >
      {chips.map((chip) => {
        const id = typeof chip === "string" ? chip : chip.id;
        const label = typeof chip === "string" ? chip : chip.label;
        const isActive = activeChip === id;

        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={cn(
              "motion-btn relative px-3.5 py-1.5 rounded-pill text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0",
              isActive
                ? layoutId
                  ? "text-white"
                  : "bg-ink text-white"
                : "bg-surface text-body border border-line hover:border-line-strong hover:text-ink hover:bg-tile"
            )}
            aria-pressed={isActive}
          >
            {isActive && layoutId && (
              <motion.span
                layoutId={layoutId}
                transition={PILL_SPRING}
                className="absolute inset-0 rounded-pill bg-ink"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{label}</span>
          </button>
        );
      })}
    </motion.div>
  );
}
