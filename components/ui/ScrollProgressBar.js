"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { GOLD_SWEEP_COLORS } from "@/lib/goldSweep";

// Matches Footer wordmark's 22deg diagonal sweep angle (90deg + 22deg = 112deg)
// and reuses exact GOLD_SWEEP_COLORS (#FFC83D / #FFF1B8) blended over #B30000.
const LEADING_GOLD_GRADIENT = `linear-gradient(112deg, transparent 0%, rgba(255, 200, 61, 0.35) 35%, rgba(255, 200, 61, 0.92) 72%, ${GOLD_SWEEP_COLORS.core} 90%, ${GOLD_SWEEP_COLORS.edge} 100%)`;
const IDLE_DELAY_MS = 150;
const FADE_DURATION_MS = 300;
const SCROLL_EPSILON = 0.5;
const ROUTE_SETTLE_MS = 200;

function isScrollableY(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.scrollHeight <= el.clientHeight + 1) return false;
  const { overflowY } = window.getComputedStyle(el);
  return overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";
}

function resolveScrollTarget() {
  const explicit = document.querySelector("[data-scroll-progress-target]");
  if (explicit) return explicit;

  const doc = document.documentElement;
  if (doc.scrollHeight > window.innerHeight + 1) return window;

  const main = document.querySelector("main");
  if (main) {
    if (isScrollableY(main)) return main;
    const minH = window.innerHeight * 0.5;
    const minW = window.innerWidth * 0.5;
    const candidates = main.querySelectorAll("*");
    for (const el of candidates) {
      if (el.clientHeight >= minH && el.clientWidth >= minW && isScrollableY(el)) {
        return el;
      }
    }
  }

  return window;
}

function getScrollMetrics(target) {
  if (target && target !== window && target.nodeType === 1) {
    const maxScroll = Math.max(0, target.scrollHeight - target.clientHeight);
    return { scrollY: target.scrollTop || 0, maxScroll };
  }
  const doc = document.documentElement;
  const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
  return { scrollY: window.scrollY || 0, maxScroll };
}

/**
 * Shared fixed 2px top crimson scroll progress indicator mounted once in RootLayout.
 * - Uses translate3d on a full-width bar so the leading golden shine never stretches.
 * - Passive scroll listeners + rAF update DOM directly (zero React re-renders on scroll).
 * - Gold appears at the right tip while scrolling in BOTH directions (down and up).
 * - Switching direction never flickers or restarts the fade; fades out 300ms after 150ms idle.
 * - Resets cleanly on route change without triggering gold from navigation alone.
 * - Recalculates automatically on resize and dynamic page height changes (ResizeObserver).
 * - Tracks window scrolling or a main-page internal scroll container if used.
 * - Keeps the bar empty when a page is too short to scroll.
 * - Under prefers-reduced-motion: reduce, shows a plain solid red progress bar.
 */
export default function ScrollProgressBar() {
  const pathname = usePathname();
  const barRef = useRef(null);
  const goldRef = useRef(null);
  const runtimeRef = useRef(null);

  useEffect(() => {
    const barEl = barRef.current;
    const goldEl = goldRef.current;
    if (!barEl || typeof window === "undefined") return;

    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduceMotion = Boolean(motionQuery?.matches);
    let scrollTarget = resolveScrollTarget();
    let lastScrollY = getScrollMetrics(scrollTarget).scrollY;
    let rafId = null;
    let idleTimerId = null;
    let settleTimerId = null;
    let isGoldActive = false;
    let isSettlingRoute = false;
    let resizeObserver = null;
    let observedTarget = null;

    const clearIdleTimer = () => {
      if (idleTimerId !== null) {
        clearTimeout(idleTimerId);
        idleTimerId = null;
      }
    };

    const clearSettleTimer = () => {
      if (settleTimerId !== null) {
        clearTimeout(settleTimerId);
        settleTimerId = null;
      }
    };

    const setGoldVisible = (visible) => {
      if (!goldEl || isGoldActive === visible) return;
      isGoldActive = visible;
      goldEl.style.opacity = visible ? "1" : "0";
    };

    const applyTransition = () => {
      if (!goldEl) return;
      goldEl.style.transition = reduceMotion
        ? "none"
        : `opacity ${FADE_DURATION_MS}ms ease-out`;
    };

    const updateBarPosition = () => {
      const { scrollY, maxScroll } = getScrollMetrics(scrollTarget);
      const progress =
        maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
      barEl.style.transform = `translate3d(${(progress - 1) * 100}%, 0, 0)`;
      return { scrollY, maxScroll, progress };
    };

    const syncObservedTarget = () => {
      if (!resizeObserver) return;
      const nextEl =
        scrollTarget && scrollTarget !== window && scrollTarget.nodeType === 1
          ? scrollTarget
          : null;
      if (observedTarget === nextEl) return;
      if (observedTarget) resizeObserver.unobserve(observedTarget);
      observedTarget = nextEl;
      if (observedTarget) resizeObserver.observe(observedTarget);
    };

    const scheduleIdleFade = () => {
      clearIdleTimer();
      idleTimerId = window.setTimeout(() => {
        idleTimerId = null;
        setGoldVisible(false);
      }, IDLE_DELAY_MS);
    };

    const handleScroll = (event) => {
      const eventTarget = event?.target;
      if (scrollTarget === window) {
        if (
          eventTarget &&
          eventTarget !== document &&
          eventTarget !== document.documentElement &&
          eventTarget !== document.body &&
          eventTarget !== window
        ) {
          return;
        }
      } else if (eventTarget !== scrollTarget) {
        return;
      }

      if (rafId !== null) return;

      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const { scrollY, maxScroll, progress } = updateBarPosition();
        const delta = scrollY - lastScrollY;
        lastScrollY = scrollY;

        if (reduceMotion || maxScroll <= 0 || isSettlingRoute) {
          clearIdleTimer();
          setGoldVisible(false);
          return;
        }

        if (Math.abs(delta) > SCROLL_EPSILON && progress > 0) {
          // Moving in either direction (growing or shrinking): keep gold lit at tip
          // without flickering or restarting opacity transition if already active.
          setGoldVisible(true);
          scheduleIdleFade();
        } else if (progress <= 0) {
          clearIdleTimer();
          setGoldVisible(false);
        }
      });
    };

    const handleUserScrollIntent = () => {
      if (!isSettlingRoute) return;
      isSettlingRoute = false;
      clearSettleTimer();
      lastScrollY = getScrollMetrics(scrollTarget).scrollY;
    };

    const recalcTargetAndPosition = ({ resetGold = false } = {}) => {
      scrollTarget = resolveScrollTarget();
      syncObservedTarget();
      const { scrollY, maxScroll } = updateBarPosition();
      lastScrollY = scrollY;
      if (resetGold || maxScroll <= 0) {
        clearIdleTimer();
        setGoldVisible(false);
      }
    };

    const handleRouteChange = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      clearIdleTimer();
      clearSettleTimer();
      setGoldVisible(false);
      isSettlingRoute = true;

      // Immediately recalculate for the new page, then re-check after paint/hydration
      recalcTargetAndPosition({ resetGold: true });

      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        recalcTargetAndPosition({ resetGold: true });
      });

      settleTimerId = window.setTimeout(() => {
        settleTimerId = null;
        isSettlingRoute = false;
        recalcTargetAndPosition({ resetGold: false });
      }, ROUTE_SETTLE_MS);
    };

    const handleResize = () => {
      recalcTargetAndPosition({ resetGold: false });
    };

    const handleMotionChange = (event) => {
      reduceMotion = Boolean(event.matches);
      if (reduceMotion) {
        clearIdleTimer();
        setGoldVisible(false);
      }
      applyTransition();
    };

    applyTransition();
    updateBarPosition();

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        recalcTargetAndPosition({ resetGold: false });
      });
      resizeObserver.observe(document.documentElement);
      if (document.body) resizeObserver.observe(document.body);
      const mainEl = document.querySelector("main");
      if (mainEl) resizeObserver.observe(mainEl);
      syncObservedTarget();
    }

    runtimeRef.current = { handleRouteChange };

    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("scroll", handleScroll, { passive: true, capture: true });
    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("wheel", handleUserScrollIntent, { passive: true });
    window.addEventListener("touchmove", handleUserScrollIntent, { passive: true });
    window.addEventListener("keydown", handleUserScrollIntent, { passive: true });
    motionQuery?.addEventListener?.("change", handleMotionChange);

    return () => {
      runtimeRef.current = null;
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("scroll", handleScroll, { capture: true });
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("wheel", handleUserScrollIntent);
      window.removeEventListener("touchmove", handleUserScrollIntent);
      window.removeEventListener("keydown", handleUserScrollIntent);
      motionQuery?.removeEventListener?.("change", handleMotionChange);
      resizeObserver?.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      clearIdleTimer();
      clearSettleTimer();
    };
  }, []);

  const prevPathnameRef = useRef(pathname);
  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;
    runtimeRef.current?.handleRouteChange();
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none overflow-hidden"
    >
      <div
        ref={barRef}
        className="relative w-full h-full bg-brand will-change-transform"
        style={{ transform: "translate3d(-100%, 0, 0)" }}
      >
        <span
          ref={goldRef}
          className="absolute top-0 bottom-0 right-0 pointer-events-none will-change-[opacity]"
          style={{
            width: "clamp(96px, 18vw, 180px)",
            background: LEADING_GOLD_GRADIENT,
            opacity: 0,
            transition: `opacity ${FADE_DURATION_MS}ms ease-out`,
          }}
        />
      </div>
    </div>
  );
}
