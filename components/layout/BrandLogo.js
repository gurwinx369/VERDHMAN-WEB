"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { startSequentialLetterSweep } from "@/lib/goldSweep";

const SHOW_HEADER_WORDMARK = true;
const NAVBAR_WORD = "Vardhman";
const NAVBAR_LETTERS = NAVBAR_WORD.split("");
const NAV_LETTER_SWEEP_MS = 250;
const NAV_WORDMARK_PAUSE_MS = 2000;

/**
 * BrandLogo component
 * Renders the official logo from /brand/vardhman-logo.jpeg
 * Uses mix-blend-mode: multiply to blend the near-white JPEG background.
 * Adds a synchronized per-letter golden sweep strictly inside "Vardhman"
 * while preserving exact font metrics, kerning, and single-word screen reader output.
 */
export default function BrandLogo() {
  const sweepRefs = useRef([]);

  useEffect(() => {
    const anims = startSequentialLetterSweep(sweepRefs.current, {
      letterDurationMs: NAV_LETTER_SWEEP_MS,
      pauseMs: NAV_WORDMARK_PAUSE_MS,
      startPaused: typeof document !== "undefined" ? document.hidden : false,
      buildKeyframes: ({ startOffset, endOffset }) => {
        const frames = [];
        if (startOffset > 0) {
          frames.push({ offset: 0, backgroundPosition: "115% 0%" });
        }
        frames.push(
          { offset: startOffset, backgroundPosition: "115% 0%" },
          { offset: endOffset, backgroundPosition: "-15% 0%" },
          { offset: 1, backgroundPosition: "-15% 0%" }
        );
        return frames;
      },
    });

    const handleVisibility = () => {
      anims.forEach((anim) => {
        if (document.hidden) anim.pause();
        else anim.play();
      });
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      anims.forEach((anim) => anim.cancel());
    };
  }, []);

  return (
    <Link
      href="/"
      className="flex items-center gap-2 md:gap-2.5 shrink-0 group"
      aria-label="Vardhman School Uniforms - since 1979"
    >
      {/* Official VSU Logo graphic */}
      <div className="relative h-[40px] md:h-[48px] w-auto aspect-[880/593] flex items-center shrink-0">
        <Image
          src="/brand/vardhman-logo.jpeg"
          alt="Vardhman School Uniforms - since 1979"
          width={880}
          height={593}
          priority
          className="h-full w-auto object-contain mix-blend-multiply"
        />
      </div>

      {/* Text block next to the logo (Figma layout) */}
      {SHOW_HEADER_WORDMARK && (
        <div className="flex flex-col leading-tight">
          <span className="relative inline-block text-brand text-base md:text-lg font-bold tracking-tight whitespace-nowrap">
            {NAVBAR_WORD}
            {/* Visual-only per-letter clipped gold sweep layers preserving exact natural kerning */}
            <span
              aria-hidden="true"
              className="vsu-nav-wm-overlay pointer-events-none select-none"
            >
              {NAVBAR_LETTERS.map((char, idx) => (
                <span
                  key={`${char}-${idx}`}
                  className="absolute inset-0 whitespace-nowrap"
                >
                  <span className="text-transparent">
                    {NAVBAR_WORD.slice(0, idx)}
                  </span>
                  <span
                    ref={(el) => {
                      sweepRefs.current[idx] = el;
                    }}
                    className="vsu-nav-wm-gold-char"
                  >
                    {char}
                  </span>
                  <span className="text-transparent">
                    {NAVBAR_WORD.slice(idx + 1)}
                  </span>
                </span>
              ))}
            </span>
          </span>
          <span className="text-muted text-[9px] md:text-[10px] uppercase tracking-wider leading-none">
            School Uniforms
          </span>
          <span className="text-muted text-[8px] md:text-[9px] italic leading-none mt-0.5">
            Est. 1979
          </span>
        </div>
      )}
    </Link>
  );
}
