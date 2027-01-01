"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const NAV_ORDER = ["/", "/shop", "/schools", "/orders", "/cart", "/account"];

function getNavIndex(pathname) {
  if (!pathname) return -1;
  if (pathname === "/") return 0;
  return NAV_ORDER.findIndex(
    (href) =>
      href !== "/" && (pathname === href || pathname.startsWith(`${href}/`))
  );
}

export default function PageTransition({ children }) {
  const pathname = usePathname();
  const wrapperRef = useRef(null);
  const prevPathRef = useRef(null);
  const animRef = useRef(null);

  useLayoutEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    // Never slide in on first load or full refresh
    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      return;
    }

    if (prevPathRef.current === pathname) return;

    const prevIdx = getNavIndex(prevPathRef.current);
    const nextIdx = getNavIndex(pathname);
    prevPathRef.current = pathname;

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      animRef.current?.cancel();
      return;
    }

    const direction =
      prevIdx !== -1 && nextIdx !== -1 && nextIdx !== prevIdx
        ? nextIdx > prevIdx
          ? 1
          : -1
        : 0;

    animRef.current?.cancel();

    const startTransform =
      direction === 0
        ? "translate3d(0, 0, 0)"
        : `translate3d(${direction * 24}px, 0, 0)`;

    animRef.current = el.animate(
      [
        { opacity: 0, transform: startTransform },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      {
        duration: 300,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      }
    );

    return () => {
      animRef.current?.cancel();
    };
  }, [pathname]);

  const isHome = pathname === "/";

  return (
    <div
      ref={wrapperRef}
      className={
        isHome
          ? "w-full"
          : "w-full pb-[calc(6.25rem+env(safe-area-inset-bottom))] md:pb-0"
      }
    >
      {children}
    </div>
  );
}
