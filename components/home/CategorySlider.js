"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight, Shirt, AlertCircle, RefreshCw } from "lucide-react";
import { isMockMode } from "@/services/apiClient";
import { productService } from "@/services/productService";
import { formatPrice } from "@/lib/format";
import { SLIDER_INTERVAL_MS } from "@/lib/config";

export default function CategorySlider() {
  const mock = isMockMode();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [categoryItems, setCategoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const sliderRef = useRef(null);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await productService.getCategories();
    if (res.success && Array.isArray(res.data)) {
      const visible = mock
        ? res.data
        : res.data.filter((c) =>
            c.productCount != null ? c.productCount > 0 : c.minPrice != null
          );
      setCategoryItems(visible);
      setCurrentIndex(0);
    } else {
      setCategoryItems([]);
      setError(res.error?.message || "Unable to load uniform categories.");
    }
    setLoading(false);
  }, [mock]);

  useEffect(() => {
    let active = true;
    productService.getCategories().then((res) => {
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        const visible = mock
          ? res.data
          : res.data.filter((c) =>
              c.productCount != null ? c.productCount > 0 : c.minPrice != null
            );
        setCategoryItems(visible);
        setCurrentIndex(0);
      } else {
        setCategoryItems([]);
        setError(res.error?.message || "Unable to load uniform categories.");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [mock]);

  const totalCards = categoryItems.length;

  const getVisibleCount = useCallback(() => {
    if (typeof window === "undefined") return 4;
    if (window.innerWidth >= 1280) return 4;
    if (window.innerWidth >= 1024) return 3;
    if (window.innerWidth >= 640) return 2;
    return 1;
  }, []);

  const [visibleCount, setVisibleCount] = useState(4);

  useEffect(() => {
    const handleResize = () => setVisibleCount(getVisibleCount());
    handleResize();
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, [getVisibleCount]);

  const maxIndex = Math.max(0, totalCards - visibleCount);
  const canScroll = totalCards > visibleCount;
  const safeIndex = Math.min(currentIndex, maxIndex);
  const isPaused = !canScroll || isInteracting || isTabHidden || !isInView;

  const nextSlide = useCallback(() => {
    if (!canScroll) return;
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  }, [canScroll, maxIndex]);

  const prevSlide = useCallback(() => {
    if (!canScroll) return;
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  }, [canScroll, maxIndex]);

  useEffect(() => {
    const handleVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    const el = sliderRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setIsInView(entry.isIntersecting));
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const interval = setInterval(nextSlide, SLIDER_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [isPaused, nextSlide]);

  const handleTouchStart = (e) => {
    if (!canScroll) return;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    if (!canScroll) return;
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!canScroll) return;
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }
  };

  if (loading) {
    return (
      <div className="relative w-full">
        <div className="sr-only" role="status" aria-live="polite" />
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-5"
          aria-busy="true"
          inert={true}
        >
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              aria-hidden="true"
              className="bg-surface border border-line rounded-card p-3 md:p-4 flex flex-col justify-between aspect-[4/4.8] sm:aspect-[4/4.5] motion-safe:animate-pulse"
            >
              <div className="w-full h-3/5 bg-tile rounded-[10px] border border-line" />
              <div className="flex items-end justify-between pt-2">
                <div className="space-y-2 flex-1 pr-3">
                  <div className="h-4 w-24 bg-tile rounded" />
                  <div className="h-3 w-16 bg-tile rounded" />
                </div>
                <div className="w-8 h-8 rounded-full bg-tile shrink-0" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="bg-surface border border-brand-line rounded-card p-8 text-center space-y-3 shadow-soft"
      >
        <AlertCircle size={32} className="mx-auto text-brand" aria-hidden="true" />
        <h3 className="text-base font-bold text-ink">Unable to load uniform categories</h3>
        <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto">{error}</p>
        <button
          type="button"
          onClick={loadCategories}
          className="motion-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark"
        >
          <RefreshCw size={14} aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  if (totalCards === 0) {
    return (
      <div className="bg-surface border border-line rounded-card p-8 sm:p-10 text-center space-y-3 shadow-soft">
        <div className="w-12 h-12 rounded-full bg-tile text-muted mx-auto flex items-center justify-center border border-line">
          <Shirt size={22} strokeWidth={1.7} aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-ink">Uniform categories are being updated</h3>
        <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto">
          New school uniform categories will appear here once published.
        </p>
        <Link
          href="/schools"
          className="motion-btn inline-flex items-center justify-center mt-1 px-5 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark shadow-soft"
        >
          Browse schools
        </Link>
      </div>
    );
  }

  return (
    <div
      className="relative w-full"
      onMouseEnter={() => setIsInteracting(true)}
      onMouseLeave={() => setIsInteracting(false)}
      onFocus={() => setIsInteracting(true)}
      onBlur={() => setIsInteracting(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      ref={sliderRef}
    >
      <div className="sr-only" role="status" aria-live="polite">
        {`${totalCards} uniform categories available`}
      </div>

      {/* Carousel Track Container */}
      <div className="overflow-hidden py-1">
        <div
          className="flex transition-transform duration-500 ease-out gap-3 md:gap-5"
          style={{
            transform: canScroll
              ? `translateX(-${safeIndex * (100 / visibleCount)}%)`
              : "none",
          }}
        >
          {categoryItems.map((category) => {
            const { minPrice } = category;

            return (
              <div
                key={category.id}
                className="shrink-0 w-[82%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] xl:w-[calc(25%-15px)]"
              >
                <Link
                  href={`/shop?category=${category.id}`}
                  className="group motion-card relative bg-surface border border-line rounded-card overflow-hidden p-3 md:p-4 flex flex-col justify-between aspect-[4/4.8] sm:aspect-[4/4.5] hover:border-line-strong block h-full"
                  aria-label={
                    minPrice != null
                      ? `Shop ${category.title} uniforms from ${formatPrice(minPrice)}`
                      : `Shop ${category.title} uniforms`
                  }
                >
                  {/* Real product cover image, or clean neutral icon tile if photo is missing */}
                  <div className="motion-card-media relative w-full h-3/5 bg-tile rounded-[10px] overflow-hidden mb-2 border border-line flex items-center justify-center">
                    {category.image ? (
                      <Image
                        src={category.image}
                        alt={category.title}
                        fill
                        loading="lazy"
                        className="object-cover"
                        sizes="(max-width: 640px) 85vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                      />
                    ) : (
                      <Shirt size={32} strokeWidth={1.5} className="text-muted" aria-hidden="true" />
                    )}
                  </div>

                  {/* Title & dynamic min price */}
                  <div className="flex items-end justify-between pt-1">
                    <div>
                      <h3 className="text-sm md:text-base font-bold text-ink group-hover:text-brand transition">
                        {category.title}
                      </h3>
                      <p className="text-xs text-muted font-medium mt-0.5 font-tabular">
                        {minPrice != null ? `From ${formatPrice(minPrice)}` : "Browse collection"}
                      </p>
                    </div>

                    <span
                      className="motion-arrow-r w-8 h-8 rounded-full bg-brand text-white flex items-center justify-center shrink-0 group-hover:bg-brand-dark transition duration-150 shadow-xs"
                      aria-hidden="true"
                    >
                      <ArrowRight size={15} strokeWidth={2.2} />
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Controls: shown only when more cards exist than fit in view */}
      {canScroll && (
        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Category slides">
            {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide group ${idx + 1}`}
                aria-selected={safeIndex === idx}
                role="tab"
                className={`h-1.5 rounded-pill transition-[width,background-color] duration-[250ms] ${
                  safeIndex === idx
                    ? "w-6 bg-brand"
                    : "w-2 bg-ink/20 hover:bg-ink/50"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous categories"
              className="motion-btn w-8 h-8 rounded-full border border-line bg-surface hover:bg-tile text-ink flex items-center justify-center disabled:opacity-40"
            >
              <ChevronLeft size={16} strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next categories"
              className="motion-btn w-8 h-8 rounded-full border border-line bg-surface hover:bg-tile text-ink flex items-center justify-center disabled:opacity-40"
            >
              <ChevronRight size={16} strokeWidth={2} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
