"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Search,
  ShoppingCart,
  Menu,
  X,
  ClipboardList,
  ChevronRight,
  User,
} from "lucide-react";
import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
  useSyncExternalStore,
} from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import { useCart } from "@/context/CartContext";
import { useProfile } from "@/context/ProfileContext";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";
import BrandLogo from "@/components/layout/BrandLogo";
import { cn } from "@/lib/cn";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/schools", label: "Schools" },
  { href: "/orders", label: "Orders" },
  { href: "/cart", label: "Cart" },
  { href: "/account", label: "Account" },
];

const DRAWER_LINKS = [
  { href: "/faq", label: "Help Centre" },
  { href: "/contact", label: "Contact Us" },
  { href: "/contact", label: "Store Locator" },
  { href: "/faq", label: "Exchange Policy" },
  { href: "#logout", label: "Log Out" },
];

const PILL_TRANSITION =
  "clip-path 500ms cubic-bezier(.4, 0, .2, 1), -webkit-clip-path 500ms cubic-bezier(.4, 0, .2, 1), opacity 200ms cubic-bezier(.4, 0, .2, 1)";
const BADGE_SPRING = { type: "spring", stiffness: 600, damping: 18 };

// Module scope so the capsule position survives a remount
let lastClip = null;
let lastObservedSize = { width: 0, height: 0 };

function getActiveHref(pathname) {
  if (!pathname) return null;
  if (pathname === "/") return "/";
  const match = NAV_LINKS.find(
    (link) =>
      link.href !== "/" &&
      (pathname === link.href || pathname.startsWith(`${link.href}/`))
  );
  return match ? match.href : null;
}

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

export default function Header() {
  const pathname = usePathname();
  const { totalItems } = useCart();
  const { profile } = useProfile();
  const { isSignedIn, signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pendingNav, setPendingNav] = useState(null);

  const prefersReducedMotion = useReducedMotion();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated
  );

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (latest) => {
    const nextScrolled = latest > 8;
    setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
  });

  const routeActiveHref = getActiveHref(pathname);
  const activeHref =
    pendingNav && pendingNav.fromPathname === pathname
      ? pendingNav.href
      : routeActiveHref;

  const navRef = useRef(null);
  const overlayRef = useRef(null);
  const activeHrefRef = useRef(activeHref);
  const readyRef = useRef(lastClip !== null);
  const lastActiveHrefRef = useRef(null);
  const reducedMotionRef = useRef(false);

  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const openedByKeyboardOrClickRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current = Boolean(prefersReducedMotion);
  }, [prefersReducedMotion]);

  useEffect(() => {
    activeHrefRef.current = activeHref;
  }, [activeHref]);

  const computeClip = useCallback((href) => {
    const list = navRef.current;
    if (!list || !href) return null;
    const el = list.querySelector(`[data-nav="${href}"]`);
    if (!el) return null;
    const elRect = el.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    if (elRect.width === 0 || listRect.width === 0) return null;
    const top = Math.max(0, elRect.top - listRect.top);
    const left = Math.max(0, elRect.left - listRect.left);
    const right = Math.max(0, listRect.right - elRect.right);
    const bottom = Math.max(0, listRect.bottom - elRect.bottom);
    return `inset(${top}px ${right}px ${bottom}px ${left}px round 999px)`;
  }, []);

  // Animate capsule whenever activeHref changes (or snap on first load / reduced motion)
  useLayoutEffect(() => {
    const overlayEl = overlayRef.current;
    if (!overlayEl) return;

    const isReduced =
      reducedMotionRef.current ||
      (typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

    if (!activeHref) {
      lastActiveHrefRef.current = null;
      lastClip = null;
      overlayEl.style.transition = isReduced
        ? "none"
        : "opacity 200ms cubic-bezier(.4, 0, .2, 1)";
      overlayEl.style.opacity = "0";
      return;
    }

    const nextClip = computeClip(activeHref);
    if (!nextClip) return;

    const shouldAnimate =
      readyRef.current &&
      lastClip !== null &&
      !isReduced;

    if (shouldAnimate) {
      overlayEl.style.transition = PILL_TRANSITION;
      overlayEl.style.clipPath = nextClip;
      overlayEl.style.webkitClipPath = nextClip;
      overlayEl.style.opacity = "1";
    } else {
      overlayEl.style.transition = "none";
      overlayEl.style.clipPath = nextClip;
      overlayEl.style.webkitClipPath = nextClip;
      overlayEl.style.opacity = "1";
      // Flush initial placement so the very next click animates smoothly from here
      void overlayEl.offsetWidth;
      readyRef.current = true;
    }

    lastClip = nextClip;
    lastActiveHrefRef.current = activeHref;
  }, [activeHref, computeClip, isHydrated, totalItems]);

  // Recalculate ONLY when nav size actually changes (resize, fonts loaded, cart badge width)
  useEffect(() => {
    const list = navRef.current;
    if (!list) return;

    lastObservedSize = {
      width: list.offsetWidth,
      height: list.offsetHeight,
    };

    const snapToCurrent = () => {
      const overlayEl = overlayRef.current;
      const href = activeHrefRef.current;
      if (!overlayEl || !href) return;
      const nextClip = computeClip(href);
      if (!nextClip) return;
      overlayEl.style.transition = "none";
      overlayEl.style.clipPath = nextClip;
      overlayEl.style.webkitClipPath = nextClip;
      lastClip = nextClip;
    };

    const handleResize = () => {
      const nextWidth = list.offsetWidth;
      const nextHeight = list.offsetHeight;
      if (
        nextWidth === lastObservedSize.width &&
        nextHeight === lastObservedSize.height
      ) {
        return;
      }
      lastObservedSize = { width: nextWidth, height: nextHeight };
      snapToCurrent();
    };

    window.addEventListener("resize", handleResize);

    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(handleResize);
      observer.observe(list);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) snapToCurrent();
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("resize", handleResize);
      observer?.disconnect();
    };
  }, [computeClip]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    if (openedByKeyboardOrClickRef.current) {
      openedByKeyboardOrClickRef.current = false;
      requestAnimationFrame(() => {
        menuButtonRef.current?.focus();
      });
    }
  };

  useEffect(() => {
    const handleOpenMenu = () => {
      openedByKeyboardOrClickRef.current = false;
      setDrawerOpen(true);
    };
    window.addEventListener("vardhman-open-menu", handleOpenMenu);
    return () => {
      window.removeEventListener("vardhman-open-menu", handleOpenMenu);
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        if (openedByKeyboardOrClickRef.current) {
          openedByKeyboardOrClickRef.current = false;
          requestAnimationFrame(() => {
            menuButtonRef.current?.focus();
          });
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  return (
    <>
      <header className="sticky top-0 z-50 px-3 pt-3 pb-2 md:px-6 md:pt-4 md:pb-3 bg-paper">
        <div
          className={cn(
            "mx-auto max-w-[1280px] flex items-center justify-between border border-brand rounded-pill px-4 py-2 md:px-6 md:py-2.5 bg-surface transition-shadow duration-[250ms]",
            scrolled ? "shadow-card" : "shadow-soft"
          )}
        >
          {/* Logo block */}
          <BrandLogo />

          {/* Desktop nav links with single clip-path sliding red capsule */}
          <nav
            ref={navRef}
            className="hidden md:flex items-center gap-1 lg:gap-2 relative"
            aria-label="Main navigation"
          >
            {/* Base interactive links layer (no individual red backgrounds) */}
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                data-nav={link.href}
                href={link.href}
                aria-current={routeActiveHref === link.href ? "page" : undefined}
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
                    link.href === routeActiveHref
                      ? null
                      : { href: link.href, fromPathname: pathname }
                  );
                }}
                className="relative px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide rounded-pill text-body hover:text-ink hover:bg-tile transition-colors duration-150 whitespace-nowrap"
              >
                <span className="inline-flex items-center">
                  {link.label}
                  {link.label === "Cart" && isHydrated && totalItems > 0 && (
                    <AnimatePresence initial={false} mode="popLayout">
                      <motion.span
                        key={totalItems}
                        initial={{ scale: 1.35 }}
                        animate={{ scale: 1 }}
                        transition={BADGE_SPRING}
                        className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.2 rounded-full text-[10px] font-bold font-tabular bg-brand text-white"
                      >
                        {totalItems}
                      </motion.span>
                    </AnimatePresence>
                  )}
                </span>
              </Link>
            ))}

            {/* Single red capsule overlay layer with mirrored white labels */}
            <div
              ref={overlayRef}
              aria-hidden="true"
              style={{
                opacity: 0,
                clipPath: lastClip ?? "inset(0 100% 0 0 round 999px)",
                WebkitClipPath: lastClip ?? "inset(0 100% 0 0 round 999px)",
              }}
              className="pointer-events-none select-none absolute inset-0 z-10 flex items-center gap-1 lg:gap-2 bg-brand text-white will-change-[clip-path]"
            >
              {NAV_LINKS.map((link) => (
                <span
                  key={link.href}
                  className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide rounded-pill whitespace-nowrap"
                >
                  <span className="inline-flex items-center">
                    {link.label}
                    {link.label === "Cart" && isHydrated && totalItems > 0 && (
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.span
                          key={totalItems}
                          initial={{ scale: 1.35 }}
                          animate={{ scale: 1 }}
                          transition={BADGE_SPRING}
                          className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.2 rounded-full text-[10px] font-bold font-tabular bg-white text-brand"
                        >
                          {totalItems}
                        </motion.span>
                      </AnimatePresence>
                    )}
                  </span>
                </span>
              ))}
            </div>
          </nav>

          {/* Right icons */}
          <div className="flex items-center gap-2 md:gap-3">
            <Link
              href="/shop"
              className="motion-btn hidden md:flex items-center justify-center w-9 h-9 rounded-full border border-line bg-surface text-ink hover:bg-tile"
              aria-label="Search"
            >
              <Search size={16} strokeWidth={1.8} />
            </Link>
            <Link
              href="/notifications"
              className="motion-btn flex items-center justify-center w-9 h-9 rounded-full border border-line bg-surface text-ink hover:bg-tile relative"
              aria-label={
                isHydrated && isSignedIn && unreadCount > 0
                  ? `Notifications (${unreadCount} unread)`
                  : "Notifications"
              }
            >
              <Bell size={16} strokeWidth={1.8} />
              {isHydrated && isSignedIn && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[10px] font-bold font-tabular flex items-center justify-center border border-surface leading-none">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
            <Link
              href={
                isHydrated && !isSignedIn && pathname && pathname !== "/account"
                  ? `/account?next=${encodeURIComponent(pathname)}`
                  : "/account"
              }
              className="motion-btn flex items-center justify-center w-8 h-8 rounded-full bg-brand-tint border border-brand-line text-brand text-xs font-bold overflow-hidden"
              aria-label={isHydrated && isSignedIn ? "My Account" : "Sign in"}
            >
              {isHydrated && isSignedIn ? (
                <span className="font-bold">{profile?.initial || "R"}</span>
              ) : (
                <User size={16} strokeWidth={1.8} aria-hidden="true" />
              )}
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              className="motion-btn hidden md:flex items-center justify-center w-9 h-9 rounded-full border border-line bg-surface text-ink hover:bg-tile"
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              onClick={() => {
                openedByKeyboardOrClickRef.current = true;
                setDrawerOpen(true);
              }}
            >
              <Menu size={16} strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-in drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[100]" aria-modal="true" role="dialog">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 bg-black/40 backdrop-blur-xs"
              onClick={closeDrawer}
            />
            <motion.aside
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 top-0 h-full w-72 bg-surface shadow-card p-6 flex flex-col gap-4 border-l border-line"
            >
              <div className="flex items-center justify-between mb-2 border-b border-line pb-3">
                <span className="text-lg font-bold text-ink">Menu</span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close menu"
                  className="motion-btn w-8 h-8 flex items-center justify-center rounded-full hover:bg-tile text-ink"
                >
                  <X size={18} strokeWidth={1.8} />
                </button>
              </div>

              {/* Orders and Cart rows for mobile menu */}
              <div className="flex flex-col border-b border-line pb-2 mb-1">
                <Link
                  href="/orders"
                  onClick={closeDrawer}
                  className="motion-btn flex items-center justify-between py-2.5 px-2 rounded-btn hover:bg-tile text-ink hover:text-brand group"
                >
                  <div className="flex items-center gap-3">
                    <ClipboardList size={18} className="text-brand" strokeWidth={1.8} />
                    <span className="text-sm font-semibold">Orders</span>
                  </div>
                  <ChevronRight size={16} className="text-muted group-hover:text-ink transition" />
                </Link>
                <Link
                  href="/cart"
                  onClick={closeDrawer}
                  className="motion-btn flex items-center justify-between py-2.5 px-2 rounded-btn hover:bg-tile text-ink hover:text-brand group"
                >
                  <div className="flex items-center gap-3">
                    <ShoppingCart size={18} className="text-brand" strokeWidth={1.8} />
                    <span className="text-sm font-semibold">Cart</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {totalItems > 0 && (
                      <span className="inline-flex items-center justify-center px-1.5 py-0.2 rounded-full text-[10px] font-bold font-tabular bg-brand text-white">
                        {totalItems}
                      </span>
                    )}
                    <ChevronRight size={16} className="text-muted group-hover:text-ink transition" />
                  </div>
                </Link>
              </div>

              {/* Standard drawer links */}
              {DRAWER_LINKS.map((link) => {
                if (link.label === "Log Out") {
                  return isHydrated && isSignedIn ? (
                    <button
                      key="logout"
                      type="button"
                      onClick={() => {
                        signOut();
                        closeDrawer();
                      }}
                      className="motion-btn text-left text-sm text-brand font-bold border-0 mt-4 py-2.5 hover:text-brand-dark"
                    >
                      Log Out
                    </button>
                  ) : (
                    <Link
                      key="signin"
                      href={
                        pathname && pathname !== "/account"
                          ? `/account?next=${encodeURIComponent(pathname)}`
                          : "/account"
                      }
                      onClick={closeDrawer}
                      className="motion-btn text-sm text-brand font-bold border-0 mt-4 py-2.5 hover:text-brand-dark"
                    >
                      Sign In
                    </Link>
                  );
                }

                return (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={closeDrawer}
                    className="motion-btn text-sm text-body py-2.5 border-b border-line last:border-0 hover:text-brand font-medium"
                  >
                    {link.label}
                  </Link>
                );
              })}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
