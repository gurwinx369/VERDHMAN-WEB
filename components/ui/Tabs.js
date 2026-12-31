"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/cn";

const PILL_SPRING = { type: "spring", stiffness: 500, damping: 40 };

export default function Tabs({ tabs, activeTab, onChange, layoutId }) {
  return (
    <motion.div
      layoutScroll
      className="flex gap-2 overflow-x-auto no-scrollbar py-1"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              "motion-btn relative px-4 py-2 rounded-pill text-[11px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 shadow-2xs",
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
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </motion.div>
  );
}
