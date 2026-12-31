"use client";

import { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { startOrderTrackSweep, attachSweepVisibility } from "@/lib/orderSweep";
import { cn } from "@/lib/cn";

export default function OrderStepper({
  current = 1,
  steps = ["Placed", "Packed", "Shipped", "Delivered"],
  cancelled = false,
}) {
  const rootRef = useRef(null);
  const beamRefs = useRef([]);

  const isCancelled =
    cancelled ||
    current <= 0 ||
    steps.some((s) => typeof s === "string" && s.toLowerCase() === "cancelled");

  const totalSegments = Math.max(0, steps.length - 1);
  const completedSegments = isCancelled
    ? 0
    : Math.max(0, Math.min(totalSegments, current - 1));

  // Dynamically sequence each completed segment one after another using shared golden sweep
  useEffect(() => {
    if (completedSegments <= 0) return;
    const elements = beamRefs.current.slice(0, completedSegments);
    const animations = startOrderTrackSweep(elements, { direction: "horizontal" });
    const detachVisibility = attachSweepVisibility(animations, rootRef.current);

    return () => {
      detachVisibility();
      animations.forEach((anim) => anim.cancel());
    };
  }, [completedSegments]);

  return (
    <div ref={rootRef} className="w-full py-1">
      <div className="relative flex items-center justify-between">
        {/* Segmented horizontal track (4px tall, circles stay on top at z-10) */}
        <div
          className="absolute left-3 right-3 top-1/2 -translate-y-1/2 h-[4px] flex z-0"
          aria-hidden="true"
        >
          {Array.from({ length: totalSegments }).map((_, segIdx) => {
            const isCompletedSegment = segIdx < completedSegments;
            return (
              <div
                key={segIdx}
                className={cn(
                  "relative flex-1 h-full overflow-hidden",
                  isCompletedSegment ? "bg-brand" : "bg-line"
                )}
              >
                {isCompletedSegment && (
                  <span
                    ref={(el) => {
                      beamRefs.current[segIdx] = el;
                    }}
                    className="vsu-stepper-segment-beam"
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Step dots */}
        {steps.map((step, idx) => {
          const stepNum = idx + 1;
          const isCompleted = stepNum < current;
          const isCurrent = stepNum === current;

          return (
            <div key={step} className="relative z-10 flex flex-col items-center">
              <div
                className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-colors",
                  isCompleted
                    ? "bg-brand border-brand text-white"
                    : isCurrent
                    ? "bg-surface border-brand text-brand ring-4 ring-brand-tint step-current-pulse"
                    : "bg-surface border-line-strong text-muted"
                )}
              >
                {isCompleted ? (
                  <Check size={12} strokeWidth={3} />
                ) : (
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full",
                      isCurrent ? "bg-brand" : "bg-line-strong"
                    )}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Aligned labels row: strictly aligned within container bounds */}
      <div className="flex items-center justify-between mt-2 pt-0.5 text-[10px] font-bold tracking-wider uppercase">
        {steps.map((step, idx) => {
          const stepNum = idx + 1;
          const isCompleted = stepNum < current;
          const isCurrent = stepNum === current;
          const isFirst = idx === 0;
          const isLast = idx === steps.length - 1;

          return (
            <div
              key={step}
              className={cn(
                "flex-1",
                isFirst
                  ? "text-left"
                  : isLast
                  ? "text-right"
                  : "text-center",
                isCurrent
                  ? "text-brand"
                  : isCompleted
                  ? "text-ink"
                  : "text-muted"
              )}
            >
              <span>{step}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
