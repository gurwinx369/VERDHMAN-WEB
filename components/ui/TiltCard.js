"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

/**
 * Subtle pointer-aware 3D tilt wrapper for cards.
 * Active strictly on hover-capable fine pointers and disabled under reduced motion.
 * Updates DOM transforms directly via rAF (zero React re-renders on pointermove).
 * Always nest INSIDE <Reveal> so transforms never collide.
 */
export default function TiltCard({
  children,
  maxRotate = 3.5,
  glare = false,
  className = "",
}) {
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const rafRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const canTilt = () => {
    if (prefersReducedMotion || typeof window === "undefined") return false;
    return window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
  };

  const handlePointerMove = (e) => {
    if (e.pointerType !== "mouse" || !canTilt()) return;
    const el = cardRef.current;
    if (!el) return;

    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current !== null) return;

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      const ry = (px - 0.5) * 2 * maxRotate;
      const rx = (0.5 - py) * 2 * maxRotate;

      el.style.transition = "transform 120ms cubic-bezier(.22, 1, .36, 1)";
      el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;

      if (glare && glareRef.current) {
        glareRef.current.style.opacity = "1";
        glareRef.current.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,255,255,0.18), transparent 60%)`;
      }
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = cardRef.current;
    if (el) {
      el.style.transition = "transform 350ms cubic-bezier(.22, 1, .36, 1)";
      el.style.transform = "";
    }
    if (glare && glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ transition: "transform 350ms cubic-bezier(.22, 1, .36, 1)" }}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      {glare && !prefersReducedMotion && (
        <span
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-card overflow-hidden transition-opacity duration-200"
          style={{ opacity: 0 }}
        />
      )}
    </div>
  );
}
