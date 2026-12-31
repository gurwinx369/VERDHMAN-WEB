"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Star } from "lucide-react";
import {
  placeholderReviewsRow1,
  placeholderReviewsRow2,
} from "@/data/reviews";

function StarRating({ rating }) {
  return (
    <div
      className="flex items-center gap-0.5 mt-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={12}
          strokeWidth={1.75}
          className={
            star <= rating
              ? "fill-brand text-brand"
              : "fill-transparent text-line-strong"
          }
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function ReviewCard({ review }) {
  const initial = review.name.trim().charAt(0).toUpperCase();

  return (
    <article className="vsu-reviews-card shrink-0 bg-surface border border-line rounded-card p-4 md:p-5 flex flex-col justify-between gap-4 shadow-soft">
      <p className="text-xs sm:text-sm text-body leading-relaxed">
        &ldquo;{review.text}&rdquo;
      </p>

      <div className="flex items-center gap-3 mt-auto">
        <div
          className="w-9 h-9 rounded-full bg-brand-tint border border-brand-line text-brand flex items-center justify-center text-xs font-bold shrink-0"
          aria-hidden="true"
        >
          {initial}
        </div>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-bold text-ink truncate">
            {review.name}
          </p>
          <StarRating rating={review.rating} />
        </div>
      </div>
    </article>
  );
}

function ReviewMarqueeRow({ reviews, speed = 34, ariaLabel, repeat = 3, paused = false }) {
  const groupRef = useRef(null);
  const [duration, setDuration] = useState(Math.round((repeat * reviews.length * 356) / speed));

  const repeatedReviews = useMemo(() => {
    const out = [];
    for (let r = 0; r < repeat; r += 1) {
      reviews.forEach((review, idx) => {
        out.push({ review, key: `${r}-${review.id}-${idx}` });
      });
    }
    return out;
  }, [reviews, repeat]);

  useEffect(() => {
    const el = groupRef.current;
    if (!el || typeof window === "undefined") return;

    const updateDuration = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 0 && speed > 0) {
        setDuration(width / speed);
      }
    };

    updateDuration();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateDuration);
    observer.observe(el);
    return () => observer.disconnect();
  }, [speed, repeatedReviews.length]);

  return (
    <div
      className={`vsu-reviews-marquee overflow-hidden w-full${paused ? " vsu-reviews-marquee-paused" : ""}`}
      aria-label={ariaLabel}
      style={{ "--vsu-reviews-duration": `${duration.toFixed(2)}s` }}
    >
      <div className="vsu-reviews-track flex flex-row flex-nowrap w-max">
        <div
          ref={groupRef}
          className="vsu-reviews-group flex flex-row flex-nowrap items-stretch gap-4 pr-4 shrink-0"
        >
          {repeatedReviews.map(({ review, key }) => (
            <ReviewCard key={key} review={review} />
          ))}
        </div>

        <div
          className="vsu-reviews-group vsu-reviews-duplicate flex flex-row flex-nowrap items-stretch gap-4 pr-4 shrink-0"
          aria-hidden="true"
        >
          {repeatedReviews.map(({ review, key }) => (
            <ReviewCard key={`dup-${key}`} review={review} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ReviewsMarquee() {
  const sectionRef = useRef(null);
  const [isInView, setIsInView] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  useEffect(() => {
    const handleVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setIsInView(entry.isIntersecting));
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isPaused = !isInView || isTabHidden;

  return (
    <section
      ref={sectionRef}
      className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10"
      aria-label="Parent reviews"
    >
      <h2 className="text-xl md:text-2xl font-bold text-ink tracking-tight mb-4 vsu-rv">
        What parents say
      </h2>

      <div className="space-y-4">
        <ReviewMarqueeRow
          reviews={placeholderReviewsRow1}
          speed={32}
          repeat={3}
          paused={isPaused}
          ariaLabel="Parent reviews row 1"
        />
        <ReviewMarqueeRow
          reviews={placeholderReviewsRow2}
          speed={38}
          repeat={3}
          paused={isPaused}
          ariaLabel="Parent reviews row 2"
        />
      </div>
    </section>
  );
}
