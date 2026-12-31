"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { useReducedMotion } from "motion/react";
import {
  Home,
  ShoppingBag,
  GraduationCap,
  User,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/cn";

const NAV_ITEMS = [
  { href: "/", label: "Home", Icon: Home, activeWidth: 88 },
  { href: "/shop", label: "Shop", Icon: ShoppingBag, activeWidth: 86 },
  { href: "/schools", label: "Schools", Icon: GraduationCap, activeWidth: 100 },
  { href: "/account", label: "Account", Icon: User, activeWidth: 100 },
  { href: "#menu", label: "Menu", Icon: Menu, activeWidth: 88 },
];

const INACTIVE_WIDTH = 44;
const PILL_EASE = "cubic-bezier(.4, 0, .2, 1)";
const PILL_DURATION = "500ms";
const INDICATOR_TRANSITION = `transform ${PILL_DURATION} ${PILL_EASE}, width ${PILL_DURATION} ${PILL_EASE}, opacity 200ms ${PILL_EASE}`;
const ITEM_TRANSITION = `width ${PILL_DURATION} ${PILL_EASE}, color 250ms ${PILL_EASE}`;
const LABEL_TRANSITION = `max-width ${PILL_DURATION} ${PILL_EASE}, opacity 260ms ${PILL_EASE}, margin-left ${PILL_DURATION} ${PILL_EASE}`;

// Module scope so the indicator position survives any remount
let lastIndicatorState = null;

function getActiveIndex(pathname) {
  if (!pathname) return -1;
  if (pathname === "/") return 0;
  if (pathname === "/shop" || pathname.startsWith("/shop/")) return 1;
  if (pathname === "/schools" || pathname.startsWith("/schools/")) return 2;
  if (pathname === "/account" || pathname.startsWith("/account/")) return 3;
  if (
    pathname === "/orders" ||
    pathname.startsWith("/orders/") ||
    pathname === "/cart" ||
    pathname.startsWith("/cart/")
  ) {
    return 4;
  }
  return -1;
}

export default function BottomNav() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [pendingNav, setPendingNav] = useState(null);

  const routeActiveIndex = useMemo(() => getActiveIndex(pathname), [pathname]);
  const activeIndex =
    pendingNav && pendingNav.fromPathname === pathname
      ? pendingNav.index
      : routeActiveIndex;

  const rowRef = useRef(null);
  const indicatorRef = useRef(null);
  const itemRefs = useRef([]);
  const labelRefs = useRef([]);
  const naturalWidthsRef = useRef(NAV_ITEMS.map((item) => item.activeWidth));
  const readyRef = useRef(lastIndicatorState !== null);
  const reducedMotionRef = useRef(false);
  const activeIndexRef = useRef(activeIndex);
  const lastSizeRef = useRef(0);

  useEffect(() => {
    reducedMotionRef.current = Boolean(prefersReducedMotion);
  }, [prefersReducedMotion]);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const computeLayout = useCallback((idx, rowWidth) => {
    const count = NAV_ITEMS.length;
    if (idx < 0 || rowWidth <= 0) {
      return { visible: false, x: 0, activeWidth: INACTIVE_WIDTH, gap: 0 };
    }

    const inactiveTotal = (count - 1) * INACTIVE_WIDTH;
    const maxActive = Math.max(76, rowWidth - inactiveTotal);
    const desired = naturalWidthsRef.current[idx] ?? NAV_ITEMS[idx].activeWidth;
    const activeWidth = Math.min(desired, maxActive);
    const freeSpace = Math.max(0, rowWidth - (inactiveTotal + activeWidth));
    const gap = freeSpace / (count - 1);
    const x = idx * (INACTIVE_WIDTH + gap);

    return { visible: true, x, activeWidth, gap };
  }, []);

  const applyLayout = useCallback(
    (idx, allowAnimate) => {
      const rowEl = rowRef.current;
      const indicatorEl = indicatorRef.current;
      if (!rowEl || !indicatorEl) return;

      const rowWidth = rowEl.clientWidth;
      if (rowWidth === 0) return;

      const isReduced =
        reducedMotionRef.current ||
        (typeof window !== "undefined" &&
          window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

      const layout = computeLayout(idx, rowWidth);
      const shouldAnimate =
        allowAnimate &&
        readyRef.current &&
        lastIndicatorState !== null &&
        !isReduced;

      // Update each item's exact width + label reveal in lockstep with the indicator
      NAV_ITEMS.forEach((_, i) => {
        const isCurrent = i === idx;
        const itemEl = itemRefs.current[i];
        const labelEl = labelRefs.current[i];

        if (itemEl) {
          itemEl.style.transition = shouldAnimate ? ITEM_TRANSITION : "none";
          itemEl.style.width = `${isCurrent ? layout.activeWidth : INACTIVE_WIDTH}px`;
        }
        if (labelEl) {
          labelEl.style.transition = shouldAnimate ? LABEL_TRANSITION : "none";
          labelEl.style.maxWidth = isCurrent ? "72px" : "0px";
          labelEl.style.opacity = isCurrent ? "1" : "0";
          labelEl.style.marginLeft = isCurrent ? "6px" : "0px";
        }
      });

      if (!layout.visible) {
        indicatorEl.style.transition = isReduced
          ? "none"
          : `opacity 200ms ${PILL_EASE}`;
        indicatorEl.style.opacity = "0";
        lastIndicatorState = null;
        return;
      }

      indicatorEl.style.transition = shouldAnimate
        ? INDICATOR_TRANSITION
        : "none";
      indicatorEl.style.transform = `translate3d(${layout.x}px, 0, 0)`;
      indicatorEl.style.width = `${layout.activeWidth}px`;
      indicatorEl.style.opacity = "1";

      if (!readyRef.current) {
        // Flush initial placement so the very first tap animates cleanly
        void indicatorEl.offsetWidth;
        readyRef.current = true;
      }

      lastIndicatorState = layout;
    },
    [computeLayout]
  );

  // Measure real text widths once (and after fonts finish loading)
  const measureNaturalWidths = useCallback(() => {
    const measured = NAV_ITEMS.map((item, i) => {
      const labelEl = labelRefs.current[i];
      if (!labelEl) return item.activeWidth;
      const textWidth = Math.ceil(labelEl.scrollWidth);
      // 18px icon + 6px gap + text width + 22px horizontal breathing room
      return Math.max(82, 18 + 6 + textWidth + 22);
    });
    naturalWidthsRef.current = measured;
  }, []);

  useLayoutEffect(() => {
    if (!readyRef.current) {
      measureNaturalWidths();
    }
    applyLayout(activeIndex, true);
  }, [activeIndex, applyLayout, measureNaturalWidths]);

  // Snap ONLY when container width actually changes (resize / orientation / fonts)
  useEffect(() => {
    const rowEl = rowRef.current;
    if (!rowEl) return;

    lastSizeRef.current = rowEl.clientWidth;

    const handleResize = () => {
      const nextWidth = rowEl.clientWidth;
      if (nextWidth === 0 || nextWidth === lastSizeRef.current) return;
      lastSizeRef.current = nextWidth;
      applyLayout(activeIndexRef.current, false);
    };

    window.addEventListener("resize", handleResize);

    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(handleResize);
      observer.observe(rowEl);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (cancelled) return;
        measureNaturalWidths();
        applyLayout(activeIndexRef.current, false);
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("resize", handleResize);
      observer?.disconnect();
    };
  }, [applyLayout, measureNaturalWidths]);

  return (
    <nav
      className="md:hidden fixed left-3 right-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 pointer-events-none"
      aria-label="Bottom navigation"
    >
      <div className="pointer-events-auto relative mx-auto max-w-[460px] h-[60px] rounded-full bg-surface border border-brand shadow-[0_8px_28px_rgba(17,17,17,0.12)] px-1.5">
        <div
          ref={rowRef}
          className="relative flex items-center justify-between w-full h-full"
        >
          {/* Single shared sliding solid brand-red pill */}
          <div
            ref={indicatorRef}
            aria-hidden="true"
            style={{
              opacity: lastIndicatorState?.visible ? 1 : 0,
              width: lastIndicatorState?.activeWidth ?? 88,
              transform: lastIndicatorState
                ? `translate3d(${lastIndicatorState.x}px, 0, 0)`
                : "translate3d(0px, 0, 0)",
            }}
            className="pointer-events-none absolute left-0 top-[7px] h-[44px] rounded-full bg-brand will-change-[transform,width]"
          />

          {NAV_ITEMS.map(({ href, label, Icon, activeWidth }, idx) => {
            const isMenuTab = href === "#menu";
            const isActive = activeIndex === idx;

            const sharedClassName = cn(
              "relative z-10 flex items-center justify-center h-[44px] min-w-[44px] rounded-full shrink-0 overflow-hidden cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2",
              isActive ? "text-white" : "text-muted hover:text-ink"
            );

            const content = (
              <>
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2 : 1.65}
                  className="shrink-0"
                  aria-hidden="true"
                />
                <span
                  ref={(el) => {
                    labelRefs.current[idx] = el;
                  }}
                  style={{
                    maxWidth: isActive ? "72px" : "0px",
                    opacity: isActive ? 1 : 0,
                    marginLeft: isActive ? "6px" : "0px",
                  }}
                  className="overflow-hidden whitespace-nowrap text-xs font-semibold leading-none tracking-[0.01em]"
                >
                  {label}
                </span>
              </>
            );

            if (isMenuTab) {
              return (
                <button
                  key={label}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  style={{ width: isActive ? `${activeWidth}px` : `${INACTIVE_WIDTH}px` }}
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent("vardhman-open-menu"));
                  }}
                  className={sharedClassName}
                  aria-label={label}
                  aria-current={routeActiveIndex === idx ? "page" : undefined}
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={label}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                href={href}
                style={{ width: isActive ? `${activeWidth}px` : `${INACTIVE_WIDTH}px` }}
                onClick={(e) => {
                  if (
                    e.metaKey ||
                    e.ctrlKey ||
                    e.shiftKey ||
                    e.altKey ||
                    e.button !== 0
                  ) {
                    return;
                  }
                  setPendingNav(
                    idx === routeActiveIndex
                      ? null
                      : { index: idx, fromPathname: pathname }
                  );
                }}
                className={sharedClassName}
                aria-label={label}
                aria-current={routeActiveIndex === idx ? "page" : undefined}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
