"use client";

import { useEffect, useRef } from "react";
import { Check, Circle } from "lucide-react";
import {
  startOrderTrackSweep,
  attachSweepVisibility,
  VERTICAL_BEAM_STYLE,
} from "@/lib/orderSweep";
import { cn } from "@/lib/cn";

const DEFAULT_STEPS = [
  "Placed",
  "Accepted",
  "Packed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

export default function OrderStepper({
  current = 1,
  steps = DEFAULT_STEPS,
  cancelled = false,
  status,
}) {
  const rootRef = useRef(null);
  const beamRefs = useRef([]);

  const normalizedStatus = String(status || "").toLowerCase();
  const isCancelled =
    cancelled ||
    normalizedStatus === "cancelled" ||
    normalizedStatus === "rejected" ||
    current <= 0 ||
    steps.some((s) => typeof s === "string" && s.toLowerCase() === "cancelled");

  // Prefer status string when provided so badge & tracker can never drift out of sync
  const statusIdx = normalizedStatus
    ? steps.findIndex(
        (s) =>
          typeof s === "string" &&
          s.toLowerCase().replace(/\s+/g, "-") === normalizedStatus
      )
    : -1;
  const activeStep = statusIdx >= 0 ? statusIdx + 1 : current;

  const totalSegments = Math.max(0, steps.length - 1);
  const completedSegments = isCancelled
    ? 0
    : Math.max(0, Math.min(totalSegments, activeStep - 1));

  useEffect(() => {
    if (isCancelled || completedSegments <= 0) return;
    const elements = beamRefs.current.slice(0, completedSegments).filter(Boolean);
    const animations = startOrderTrackSweep(elements, { direction: "vertical" });
    const detachVisibility = attachSweepVisibility(animations, rootRef.current);

    return () => {
      detachVisibility();
      animations.forEach((anim) => anim.cancel());
    };
  }, [isCancelled, completedSegments]);

  if (isCancelled) {
    return null;
  }

  return (
    <ol
      ref={rootRef}
      className="w-full py-1 space-y-0"
      aria-label="Order tracking timeline"
    >
      {steps.map((step, idx) => {
        const stepNum = idx + 1;
        const isCompleted = stepNum < activeStep;
        const isCurrent = stepNum === activeStep;
        const isLast = idx === steps.length - 1;

        return (
          <li key={step} className="flex gap-3 min-w-0">
            <div className="flex flex-col items-center shrink-0">
              <div
                className={cn(
                  "w-5 h-5 rounded-full flex items-center justify-center border-2 transition-colors mt-0.5",
                  isCompleted
                    ? "bg-brand border-brand text-white"
                    : isCurrent
                      ? "bg-surface border-brand text-brand ring-4 ring-brand-tint step-current-pulse"
                      : "bg-surface border-line-strong text-muted"
                )}
              >
                {isCompleted ? (
                  <Check size={11} strokeWidth={3} aria-hidden="true" />
                ) : isCurrent ? (
                  <span className="w-2 h-2 rounded-full bg-brand" />
                ) : (
                  <Circle size={8} strokeWidth={2} aria-hidden="true" />
                )}
              </div>

              {!isLast && (
                <div
                  className={cn(
                    "relative w-[3px] flex-1 min-h-[20px] overflow-hidden",
                    isCompleted ? "bg-brand" : "bg-line"
                  )}
                  aria-hidden="true"
                >
                  {isCompleted && (
                    <span
                      ref={(el) => {
                        beamRefs.current[idx] = el;
                      }}
                      style={VERTICAL_BEAM_STYLE}
                      className="vsu-stepper-segment-beam-vertical"
                    />
                  )}
                </div>
              )}
            </div>

            <div className={cn("flex-1 min-w-0 flex flex-wrap items-center gap-2", isLast ? "pb-0.5" : "pb-3.5")}>
              <span
                className={cn(
                  "text-xs leading-snug",
                  isCurrent
                    ? "font-bold text-brand"
                    : isCompleted
                      ? "font-semibold text-ink"
                      : "font-medium text-muted"
                )}
              >
                {step}
              </span>
              {isCurrent && (
                <span className="px-1.5 py-0.5 rounded-pill bg-brand-tint text-brand border border-brand-line text-[9px] font-bold uppercase tracking-wider leading-none">
                  Current
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
