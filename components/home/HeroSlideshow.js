"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { heroSlides as fallbackSlides } from "@/data/heroSlides";
import { contentService } from "@/services/contentService";
import HeroContent from "./HeroContent";
import { HERO_INTERVAL_MS } from "@/lib/config";

const CROSSFADE_MS = 800;

export default function HeroSlideshow() {
  const heroRef = useRef(null);
  const [slideState, setSlideState] = useState({
    current: 0,
    previous: null,
    timerKey: 0,
  });
  const [isManualPaused, setIsManualPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);

  const [heroSlides, setHeroSlides] = useState(fallbackSlides);

  useEffect(() => {
    let active = true;
    contentService.getBanners().then((res) => {
      if (!active || !res.success || !Array.isArray(res.data) || res.data.length === 0) return;
      const mapped = res.data
        .filter((b) => b.active !== false && (b.imageUrl || b.src))
        .map((b, i) => ({
          id: b.id || `banner-${i}`,
          src: b.imageUrl || b.src,
          alt: b.alt || b.title || "Vardhman School Uniforms",
          title: b.title || "Vardhman School Uniforms",
        }));
      if (mapped.length > 0) setHeroSlides(mapped);
    });
    return () => {
      active = false;
    };
  }, []);

  const totalSlides = heroSlides.length;
  const currentSlide = slideState.current;
  const previousSlide = slideState.previous;
  const nextSlideIndex = (currentSlide + 1) % totalSlides;
  const isPaused = isManualPaused || isTabHidden || !isInView;
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  const goToSlide = useCallback(
    (targetIndex) => {
      setSlideState((prev) => {
        const normalized = ((targetIndex % totalSlides) + totalSlides) % totalSlides;
        if (normalized === prev.current) {
          // Clicking the active dot restarts the 3s timer without flashing the image
          return { ...prev, timerKey: prev.timerKey + 1 };
        }
        return {
          current: normalized,
          previous: prev.current,
          timerKey: prev.timerKey + 1,
        };
      });
    },
    [totalSlides]
  );

  const nextSlide = useCallback(() => {
    setSlideState((prev) => ({
      current: (prev.current + 1) % totalSlides,
      previous: prev.current,
      timerKey: prev.timerKey + 1,
    }));
  }, [totalSlides]);

  const prevSlide = useCallback(() => {
    setSlideState((prev) => ({
      current: (prev.current - 1 + totalSlides) % totalSlides,
      previous: prev.current,
      timerKey: prev.timerKey + 1,
    }));
  }, [totalSlides]);

  useEffect(() => {
    const handleVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Pause hero autoplay when scrolled off screen
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setIsInView(entry.isIntersecting));
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-advance timer (every 3s; paused when manual-paused, tab hidden, offscreen, or reduced motion)
  useEffect(() => {
    if (isPaused || prefersReducedMotion) return;
    const t = setTimeout(nextSlide, HERO_INTERVAL_MS);
    return () => clearTimeout(t);
  }, [currentSlide, slideState.timerKey, isPaused, prefersReducedMotion, nextSlide]);

  // Touch swipe support
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 50) {
      nextSlide();
    } else if (diff < -50) {
      prevSlide();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const isAutoplayActive = !isPaused && !prefersReducedMotion;

  return (
    <section
      ref={heroRef}
      className="relative w-full bg-ink text-white overflow-hidden min-h-[520px] md:min-h-[520px] flex items-center group"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      aria-label="Official School Uniforms Hero Slideshow"
      aria-roledescription="carousel"
    >
      {/* Scroll-linked parallax wrapper (separate from slide opacity/scale transforms) */}
      <motion.div
        style={{ y: prefersReducedMotion ? 0 : parallaxY }}
        className="absolute inset-0 z-0 overflow-hidden will-change-transform bg-ink"
      >
        {/* All slides stay mounted so incoming image crossfades cleanly over opaque previous slide */}
        {heroSlides.map((slide, idx) => {
          const isActive = idx === currentSlide;
          const isPrevious = idx === previousSlide;
          const isNext = idx === nextSlideIndex;
          const shouldFadeIn = isActive && previousSlide !== null && !prefersReducedMotion;
          const shouldKeepZoom = (isActive || isPrevious) && !prefersReducedMotion;

          return (
            <div
              key={slide.id}
              className={
                shouldFadeIn
                  ? "absolute inset-0 w-full h-full vsu-hero-fade-in"
                  : "absolute inset-0 w-full h-full"
              }
              style={{
                opacity: isActive || isPrevious ? 1 : 0,
                zIndex: isActive ? 2 : isPrevious ? 1 : 0,
                pointerEvents: isActive ? "auto" : "none",
              }}
              role="group"
              aria-roledescription="slide"
              aria-label={`${slide.title} (${idx + 1} of ${totalSlides})`}
              aria-hidden={!isActive}
            >
              <div
                className={
                  shouldKeepZoom
                    ? "relative w-full h-full vsu-hero-zoom will-change-transform"
                    : "relative w-full h-full"
                }
                style={
                  shouldKeepZoom
                    ? {
                        animationDuration: `${HERO_INTERVAL_MS + CROSSFADE_MS}ms`,
                        animationPlayState: isPaused ? "paused" : "running",
                      }
                    : undefined
                }
              >
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  priority={idx === 0}
                  loading={idx === 0 || isActive || isNext ? "eager" : "lazy"}
                  className="object-cover object-center"
                  sizes="100vw"
                />
              </div>
            </div>
          );
        })}

        {/* Dark gradient overlay for WCAG AA contrast (≥ 4.5:1 on white text) */}
        <div
          className="absolute inset-0 z-20 pointer-events-none bg-gradient-to-r from-black/85 via-black/60 to-black/40"
          aria-hidden="true"
        />
      </motion.div>

      {/* Manual Navigation Arrows (Hover / Focusable) */}
      <button
        type="button"
        onClick={prevSlide}
        aria-label="Previous hero slide"
        className="motion-btn absolute left-3 md:left-6 z-30 p-2 md:p-3 rounded-full bg-black/40 hover:bg-black/75 text-white/80 hover:text-white backdrop-blur-sm border border-white/20 opacity-0 group-hover:opacity-100 focus:opacity-100"
      >
        <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={nextSlide}
        aria-label="Next hero slide"
        className="motion-btn absolute right-3 md:right-6 z-30 p-2 md:p-3 rounded-full bg-black/40 hover:bg-black/75 text-white/80 hover:text-white backdrop-blur-sm border border-white/20 opacity-0 group-hover:opacity-100 focus:opacity-100"
      >
        <ChevronRight className="w-5 h-5 md:w-6 md:h-6" aria-hidden="true" />
      </button>

      {/* Dedicated Single HeroContent Layer */}
      <HeroContent
        currentSlide={currentSlide}
        timerKey={slideState.timerKey}
        totalSlides={totalSlides}
        onSelectSlide={goToSlide}
        isPaused={isManualPaused}
        isAutoplayActive={isAutoplayActive}
        onTogglePause={() => setIsManualPaused((prev) => !prev)}
      />
    </section>
  );
}
