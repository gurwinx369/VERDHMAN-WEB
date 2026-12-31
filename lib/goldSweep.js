/**
 * Shared Golden Letter-by-Letter Sweep Config & Sequencer
 * Used by both Footer ("VARDHMAN" SVG wordmark) and BrandLogo ("Vardhman" navbar text)
 * with zero external dependencies and one unified cycle per wordmark so letters never drift.
 */

export const GOLD_SWEEP_COLORS = {
  edge: "#FFC83D",
  core: "#FFF1B8",
};

/**
 * Starts a synchronized Web Animations API sweep cycle across an ordered list of elements.
 * Only one letter shines at any moment, moving left to right, then pausing before looping.
 */
export function startSequentialLetterSweep(
  elements,
  {
    letterDurationMs = 600,
    pauseMs = 1000,
    buildKeyframes,
    startPaused = false,
  } = {}
) {
  if (typeof window === "undefined") return [];
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return [];

  const totalCount = elements.length;
  const totalCycleMs = totalCount * letterDurationMs + pauseMs;
  if (totalCount === 0 || totalCycleMs <= 0) return [];

  return elements
    .map((el, index) => {
      if (!el || typeof el.animate !== "function") return null;

      const startOffset = (index * letterDurationMs) / totalCycleMs;
      const endOffset = ((index + 1) * letterDurationMs) / totalCycleMs;
      const keyframes = buildKeyframes({ startOffset, endOffset });

      const anim = el.animate(keyframes, {
        duration: totalCycleMs,
        iterations: Infinity,
        easing: "linear",
      });
      if (startPaused) anim.pause();
      return anim;
    })
    .filter(Boolean);
}
