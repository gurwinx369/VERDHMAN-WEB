/**
 * Shared Golden Order Tracking Sweep
 * Used identically by both horizontal OrderStepper and vertical Order Tracking timeline.
 * Colours: #FFC83D / #FFF1B8.
 * Timing: 1000ms per completed segment + 800ms pause, linear, infinite.
 */

export const ORDER_SEGMENT_SWEEP_MS = 1000;
export const ORDER_CYCLE_PAUSE_MS = 800;

export const VERTICAL_BEAM_STYLE = {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  width: "100%",
  height: "40%",
  zIndex: 2,
  pointerEvents: "none",
  background:
    "linear-gradient(180deg, transparent, #FFC83D, #FFF1B8, #FFC83D, transparent)",
  transform: "translate3d(0, -100%, 0)",
  opacity: 0,
  willChange: "transform, opacity",
};

export function attachSweepVisibility(animations, observeEl) {
  if (typeof window === "undefined" || !animations.length) return () => {};
  let inView = true;

  const sync = () => {
    const shouldPlay = inView && !document.hidden;
    animations.forEach((anim) => {
      if (shouldPlay) anim.play();
      else anim.pause();
    });
  };

  document.addEventListener("visibilitychange", sync);

  let observer;
  if (observeEl && typeof IntersectionObserver !== "undefined") {
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          inView = entry.isIntersecting;
        });
        sync();
      },
      { threshold: 0.05 }
    );
    observer.observe(observeEl);
  } else {
    sync();
  }

  return () => {
    document.removeEventListener("visibilitychange", sync);
    observer?.disconnect();
  };
}

export function startOrderTrackSweep(elements, { direction = "horizontal" } = {}) {
  if (typeof window === "undefined") return [];
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return [];

  const validElements = elements.filter(
    (el) => el && typeof el.animate === "function"
  );
  const completedCount = validElements.length;
  if (completedCount === 0) return [];

  const totalCycleMs =
    completedCount * ORDER_SEGMENT_SWEEP_MS + ORDER_CYCLE_PAUSE_MS;

  const startPos =
    direction === "vertical"
      ? "translate3d(0, -100%, 0)"
      : "translate3d(-100%, 0, 0)";
  const fadeInPos =
    direction === "vertical"
      ? "translate3d(0, -96%, 0)"
      : "translate3d(-96%, 0, 0)";
  const fadeOutPos =
    direction === "vertical"
      ? "translate3d(0, 246%, 0)"
      : "translate3d(246%, 0, 0)";
  const endPos =
    direction === "vertical"
      ? "translate3d(0, 250%, 0)"
      : "translate3d(250%, 0, 0)";

  return validElements.map((el, segIdx) => {
    const startOffset = (segIdx * ORDER_SEGMENT_SWEEP_MS) / totalCycleMs;
    const endOffset = ((segIdx + 1) * ORDER_SEGMENT_SWEEP_MS) / totalCycleMs;
    const fadeInOffset = Math.min(endOffset, startOffset + 0.015);
    const fadeOutOffset = Math.max(startOffset, endOffset - 0.015);

    const keyframes = [];
    if (startOffset > 0) {
      keyframes.push({ offset: 0, transform: startPos, opacity: 0 });
    }
    keyframes.push(
      { offset: startOffset, transform: startPos, opacity: 0 },
      { offset: fadeInOffset, transform: fadeInPos, opacity: 1 },
      { offset: fadeOutOffset, transform: fadeOutPos, opacity: 1 },
      { offset: endOffset, transform: endPos, opacity: 0 },
      { offset: 1, transform: endPos, opacity: 0 }
    );

    return el.animate(keyframes, {
      duration: totalCycleMs,
      iterations: Infinity,
      easing: "linear",
    });
  });
}
