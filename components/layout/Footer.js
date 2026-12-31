"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Phone } from "lucide-react";
import { shopConfig } from "@/lib/shopConfig";
import { GOLD_SWEEP_COLORS, startSequentialLetterSweep } from "@/lib/goldSweep";

const QUICK_LINKS = [
  { href: "/shop", label: "Shop All" },
  { href: "/schools", label: "Schools Directory" },
  { href: "/orders", label: "Track Orders" },
  { href: "/about", label: "About Us" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact Us" },
  { href: "/privacy", label: "Privacy Policy" },
];

const WORDMARK_LETTERS = [
  { char: "V", start: "#F2C0C0", end: "#DE6262" },
  { char: "A", start: "#DC5C5C", end: "#C62B2B" },
  { char: "R", start: "#C22222", end: "#B30000" },
  { char: "D", start: "#B30000", end: "#E67575" },
  { char: "H", start: "#D64F4F", end: "#A00000" },
  { char: "M", start: "#A30000", end: "#C42A2A" },
  { char: "A", start: "#C83434", end: "#DF6666" },
  { char: "N", start: "#E16A6A", end: "#F4C7C7" },
];

const LETTER_SWEEP_MS = 600;
const WORDMARK_PAUSE_MS = 1000;

const LETTER_TEXT_STYLE = {
  fontFamily: "var(--font-sans), Roboto, sans-serif",
  fontWeight: 700,
  fontSize: "136px",
};

const INTERACTIVE_SELECTOR =
  "a, button, input, select, textarea, [role='button'], [role='link']";

const emptySubscribe = () => () => {};
const getClientYear = () => new Date().getFullYear();
const getServerYear = () => 2026;

function WordmarkLetter({ char, index, start, end, sweepRef }) {
  const baseId = `vsu-wm-base-${index}`;
  const goldId = `vsu-wm-gold-${index}`;
  const clipId = `vsu-wm-clip-${index}`;

  return (
    <span className="vsu-wm-letter relative inline-flex items-center justify-center flex-1 min-w-0 max-w-[140px]">
      <svg
        viewBox="0 0 140 160"
        className="block w-full h-auto overflow-visible"
        role="presentation"
        focusable="false"
      >
        <defs>
          <linearGradient id={baseId} x1="0%" y1="15%" x2="100%" y2="85%">
            <stop offset="0%" stopColor={start} />
            <stop offset="100%" stopColor={end} />
          </linearGradient>

          <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={GOLD_SWEEP_COLORS.edge} stopOpacity="0" />
            <stop offset="22%" stopColor={GOLD_SWEEP_COLORS.edge} stopOpacity="0.92" />
            <stop offset="50%" stopColor={GOLD_SWEEP_COLORS.core} stopOpacity="1" />
            <stop offset="78%" stopColor={GOLD_SWEEP_COLORS.edge} stopOpacity="0.92" />
            <stop offset="100%" stopColor={GOLD_SWEEP_COLORS.edge} stopOpacity="0" />
          </linearGradient>

          <clipPath id={clipId}>
            <text
              x="70"
              y="128"
              textAnchor="middle"
              style={LETTER_TEXT_STYLE}
            >
              {char}
            </text>
          </clipPath>
        </defs>

        {/* Base red gradient letter (unchanged) */}
        <text
          x="70"
          y="128"
          textAnchor="middle"
          fill={`url(#${baseId})`}
          style={LETTER_TEXT_STYLE}
        >
          {char}
        </text>

        {/* Diagonal golden band strictly clipped inside this letter */}
        <g clipPath={`url(#${clipId})`} pointerEvents="none">
          <g ref={sweepRef} className="vsu-wm-gold-sweep">
            <rect
              x="31"
              y="-40"
              width="78"
              height="240"
              transform="rotate(-22 70 80)"
              fill={`url(#${goldId})`}
            />
          </g>
        </g>
      </svg>
    </span>
  );
}

export default function Footer() {
  const year = useSyncExternalStore(emptySubscribe, getClientYear, getServerYear);
  const cardRef = useRef(null);
  const wordmarkRef = useRef(null);
  const sweepRefs = useRef([]);
  const sweepAnimsRef = useRef([]);
  const pointerDownRef = useRef(null);
  const zoomAnimRef = useRef(null);
  const [isWordmarkInView, setIsWordmarkInView] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  // Track tab visibility so footer sweep pauses when tab is hidden
  useEffect(() => {
    const handleVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Observe wordmark visibility to pause/resume sweep when off screen
  useEffect(() => {
    const el = wordmarkRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsWordmarkInView(entry.isIntersecting);
        });
      },
      { threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Single shared 5.8s cycle across all 8 letters so they never drift out of order
  useEffect(() => {
    const anims = startSequentialLetterSweep(sweepRefs.current, {
      letterDurationMs: LETTER_SWEEP_MS,
      pauseMs: WORDMARK_PAUSE_MS,
      startPaused: true,
      buildKeyframes: ({ startOffset, endOffset }) => {
        const keyframes = [];
        if (startOffset > 0) {
          keyframes.push({
            offset: 0,
            transform: "translate3d(-135px, 0, 0)",
          });
        }
        keyframes.push(
          {
            offset: startOffset,
            transform: "translate3d(-135px, 0, 0)",
          },
          {
            offset: endOffset,
            transform: "translate3d(135px, 0, 0)",
          },
          {
            offset: 1,
            transform: "translate3d(135px, 0, 0)",
          }
        );
        return keyframes;
      },
    });

    sweepAnimsRef.current = anims;

    return () => {
      anims.forEach((anim) => anim.cancel());
      sweepAnimsRef.current = [];
    };
  }, []);

  // Play or pause all 8 letter animations together in lockstep
  useEffect(() => {
    const shouldPlay = isWordmarkInView && !isTabHidden;
    sweepAnimsRef.current.forEach((anim) => {
      if (shouldPlay) {
        anim.play();
      } else {
        anim.pause();
      }
    });
  }, [isWordmarkInView, isTabHidden]);

  useEffect(() => {
    return () => {
      zoomAnimRef.current?.cancel();
    };
  }, []);

  const triggerCardZoom = () => {
    const el = cardRef.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    zoomAnimRef.current?.cancel();
    zoomAnimRef.current = el.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.022)", offset: 0.38 },
        { transform: "scale(1)" },
      ],
      {
        duration: 550,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      }
    );
  };

  const handleCardPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target?.closest?.(INTERACTIVE_SELECTOR)) {
      pointerDownRef.current = null;
      return;
    }
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleCardPointerUp = (e) => {
    const down = pointerDownRef.current;
    pointerDownRef.current = null;
    if (!down) return;
    if (e.target?.closest?.(INTERACTIVE_SELECTOR)) return;

    const distance = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    // Ignore touch scroll/swipe gestures
    if (distance < 10) {
      triggerCardZoom();
    }
  };

  const handleCardPointerCancel = () => {
    pointerDownRef.current = null;
  };

  return (
    <footer className="relative z-0 bg-paper text-body mt-auto px-3 pt-4 pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:px-6 md:pt-8 md:pb-8 overflow-x-clip">
      <div className="vsu-rv vsu-rv-footer">
      <div
        ref={cardRef}
        onPointerDown={handleCardPointerDown}
        onPointerUp={handleCardPointerUp}
        onPointerCancel={handleCardPointerCancel}
        className="vsu-footer-card mx-auto max-w-[1280px] bg-surface border border-brand-line rounded-[24px] md:rounded-[36px] px-6 pt-8 pb-6 sm:px-8 sm:pt-10 sm:pb-7 lg:px-12 lg:pt-14 lg:pb-8 shadow-soft overflow-hidden"
      >
        {/* Top 3-column grid: 1 col mobile, 2 cols tablet, 3 cols desktop */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-9 sm:gap-10 lg:gap-12 items-start">
          {/* Brand block */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex flex-col leading-tight mb-4">
              <span className="text-brand text-2xl font-bold tracking-tight">
                {shopConfig.brandTitle}
              </span>
              <span className="text-muted text-[10px] uppercase tracking-widest font-semibold mt-0.5">
                {shopConfig.brandSubtitle}
              </span>
            </div>
            <p className="text-muted text-sm leading-relaxed max-w-xs">
              {shopConfig.tagline}
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-muted mb-4">
              Quick Links
            </h3>
            <ul className="space-y-3">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="inline-block text-sm font-medium text-ink/90 hover:text-brand transition-colors duration-150 rounded-[4px]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Helpline */}
          <div>
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-muted mb-4">
              Helpline
            </h3>
            <a
              href={shopConfig.phoneHref}
              className="inline-flex items-center gap-2.5 text-lg font-medium text-ink hover:text-brand transition-colors duration-150 font-tabular rounded-[4px]"
            >
              <Phone size={18} strokeWidth={1.6} className="text-brand shrink-0" />
              {shopConfig.phone}
            </a>
            <p className="text-muted text-xs mt-2.5 leading-relaxed">
              {shopConfig.hoursLabel}
            </p>
          </div>
        </div>

        {/* Per-letter SVG wordmark with sequential golden sweep */}
        <div
          ref={wordmarkRef}
          className="mt-10 sm:mt-12 lg:mt-14 py-2 px-1 sm:px-2 flex items-center justify-between gap-1 sm:gap-2 md:gap-3 select-none"
          aria-hidden="true"
        >
          {WORDMARK_LETTERS.map((item, idx) => (
            <WordmarkLetter
              key={`${item.char}-${idx}`}
              char={item.char}
              index={idx}
              start={item.start}
              end={item.end}
              sweepRef={(el) => {
                sweepRefs.current[idx] = el;
              }}
            />
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-6 sm:mt-8 pt-5 border-t border-line flex flex-col md:flex-row items-start md:items-center justify-between gap-2.5 md:gap-6">
          <p
            className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-muted font-tabular"
            suppressHydrationWarning
          >
            © {year} {shopConfig.legalName} · Since {shopConfig.established}
          </p>
          <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-muted md:text-right">
            {shopConfig.footnote}
          </p>
        </div>
      </div>
      </div>
    </footer>
  );
}
