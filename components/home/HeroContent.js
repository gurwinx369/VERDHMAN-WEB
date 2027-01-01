"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Truck, Pause, Play, ArrowRight } from "lucide-react";
import { heroContent } from "@/data/heroContent";
import { HERO_INTERVAL_MS } from "@/lib/config";
import { cn } from "@/lib/cn";

export default function HeroContent({
  currentSlide,
  timerKey = 0,
  totalSlides,
  onSelectSlide,
  isPaused = false,
  isAutoplayActive = false,
  onTogglePause,
}) {
  return (
    <div className="relative z-30 mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-10 md:py-20 pointer-events-none">
      <div className="max-w-2xl space-y-4 pointer-events-auto text-center md:text-left mx-auto md:mx-0">
        {/* Eyebrow Badge: CSS entrance at 0s, subtle caption refresh on slide change */}
        <div
          className="inline-block vsu-hero-enter"
          style={{ animationDelay: "0s", animationDuration: "0.45s" }}
        >
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-black/60 backdrop-blur-md border border-white/20 text-[10px] md:text-xs font-bold tracking-widest uppercase text-white shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" aria-hidden="true" />
            <span key={currentSlide} className="vsu-hero-eyebrow-refresh">
              {heroContent.eyebrow}
            </span>
          </span>
        </div>

        {/* Masked Line-Rise Headline (CSS-only transform, opacity: 1 for instant LCP) */}
        <h1 className="text-[clamp(1.75rem,4.2vw,3.25rem)] text-white leading-[1.12] tracking-tight">
          <span className="block overflow-hidden pb-[0.18em] -mb-[0.18em]">
            <span
              className="block font-bold vsu-line-rise"
              style={{ animationDelay: "0.06s" }}
            >
              {heroContent.headlineLine1}
            </span>
          </span>
          <span className="block overflow-hidden pb-[0.18em] -mb-[0.18em] mt-0.5">
            <span
              className="block font-normal italic text-white/95 vsu-line-rise"
              style={{ animationDelay: "0.16s" }}
            >
              {heroContent.headlineLine2}
            </span>
          </span>
        </h1>

        {/* Subline with Red Truck Icon */}
        <div
          className="flex items-center justify-center md:justify-start gap-2 text-xs md:text-sm text-white/90 vsu-hero-enter"
          style={{ animationDelay: "0.24s", animationDuration: "0.48s" }}
        >
          <Truck
            size={18}
            className="text-brand shrink-0"
            strokeWidth={2.2}
            aria-hidden="true"
          />
          <span className="leading-relaxed">{heroContent.subline}</span>
        </div>

        {/* Action Buttons: single row on 360px mobile without wrapping or overflow */}
        <div
          className="pt-2 flex flex-row items-center justify-center md:justify-start gap-2.5 sm:gap-3 w-full [&>*]:flex-1 md:[&>*]:flex-initial vsu-hero-enter"
          style={{ animationDelay: "0.32s", animationDuration: "0.48s" }}
        >
          <Link
            href={heroContent.primaryCta.href}
            className="motion-btn motion-arrow-r inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-2.5 md:py-3 rounded-btn bg-brand text-white font-bold text-[11px] sm:text-xs md:text-sm uppercase tracking-wide sm:tracking-wider hover:bg-brand-dark shadow-md text-center whitespace-nowrap"
          >
            <span>{heroContent.primaryCta.label}</span>
            <ArrowRight size={14} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />
          </Link>
          <Link
            href={heroContent.secondaryCta.href}
            className="motion-btn inline-flex items-center justify-center px-3 sm:px-6 py-2.5 md:py-3 rounded-btn bg-surface text-ink font-bold text-[11px] sm:text-xs md:text-sm uppercase tracking-wide sm:tracking-wider hover:bg-tile hover:border-line-strong shadow-md border border-line text-center whitespace-nowrap"
          >
            {heroContent.secondaryCta.label}
          </Link>
        </div>

        {/* Dots Indicator with timed progress fill + Pause/Play button (only when 2+ slides exist) */}
        {totalSlides > 1 && (
          <div className="pt-6 flex items-center justify-center md:justify-start gap-3">
            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label="Hero slide selection"
            >
              {Array.from({ length: totalSlides }).map((_, idx) => {
                const isActive = currentSlide === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSelectSlide(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    aria-current={isActive ? "true" : undefined}
                    aria-selected={isActive}
                    role="tab"
                    className={cn(
                      "relative h-2 rounded-pill overflow-hidden transition-[width,background-color] duration-[250ms]",
                      isActive
                        ? "w-8 bg-white/35 shadow-sm"
                        : "w-2.5 bg-white/40 hover:bg-white/70"
                    )}
                  >
                    {isActive &&
                      (isAutoplayActive ? (
                        <motion.span
                          key={`${currentSlide}-${timerKey}-play`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: HERO_INTERVAL_MS / 1000,
                            ease: "linear",
                          }}
                          style={{ originX: 0 }}
                          className="absolute inset-0 bg-white/95 rounded-pill"
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          className="absolute inset-0 bg-white/90 rounded-pill"
                          aria-hidden="true"
                        />
                      ))}
                  </button>
                );
              })}
            </div>

            {onTogglePause && (
              <button
                type="button"
                onClick={onTogglePause}
                aria-label={isPaused ? "Play slideshow" : "Pause slideshow"}
                aria-pressed={isPaused}
                className="motion-btn inline-flex items-center justify-center w-6 h-6 rounded-full bg-black/45 hover:bg-black/75 border border-white/25 text-white/90 hover:text-white"
              >
                {isPaused ? (
                  <Play size={11} className="fill-current ml-0.5" aria-hidden="true" />
                ) : (
                  <Pause size={11} className="fill-current" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
