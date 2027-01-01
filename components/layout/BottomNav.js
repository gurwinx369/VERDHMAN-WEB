"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useSyncExternalStore,
} from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  Home,
  ShoppingBag,
  ShoppingCart,
  GraduationCap,
  User,
  ClipboardList,
  HelpCircle,
  PhoneCall,
  MapPin,
  RotateCcw,
  LogOut,
  LogIn,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";

const PILL_ITEMS = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/shop", label: "Shop", Icon: ShoppingBag },
  { href: "/cart", label: "Cart", Icon: ShoppingCart, isCart: true },
  { href: "/schools", label: "Schools", Icon: GraduationCap },
  { href: "/account", label: "Profile", Icon: User },
];

const MENU_OPTIONS = [
  { key: "orders", href: "/orders", label: "Orders", Icon: ClipboardList },
  { key: "cart", href: "/cart", label: "Cart", Icon: ShoppingCart, isCart: true },
  { key: "help", href: "/faq", label: "Help Centre", Icon: HelpCircle },
  { key: "contact", href: "/contact", label: "Contact Us", Icon: PhoneCall },
  { key: "store", href: "/contact", label: "Store Locator", Icon: MapPin },
  { key: "exchange", href: "/faq", label: "Exchange Policy", Icon: RotateCcw },
];

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

const PILL_SPRING = { type: "spring", stiffness: 520, damping: 38 };

function getActiveIndex(pathname) {
  if (!pathname) return -1;
  if (pathname === "/") return 0;
  if (pathname === "/shop" || pathname.startsWith("/shop/")) return 1;
  if (pathname === "/cart" || pathname.startsWith("/cart/")) return 2;
  if (pathname === "/schools" || pathname.startsWith("/schools/")) return 3;
  if (pathname === "/account" || pathname.startsWith("/account/")) return 4;
  return -1;
}

export default function BottomNav() {
  const pathname = usePathname();
  const { totalItems } = useCart();
  const { isSignedIn, signOut } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [hiddenForSearch, setHiddenForSearch] = useState(false);
  const menuButtonRef = useRef(null);
  const pushedMenuHistoryRef = useRef(false);
  const prevPathnameRef = useRef(pathname);

  const activeIndex = getActiveIndex(pathname);

  const closeMenu = useCallback((fromPopState = false) => {
    setMenuOpen(false);
    if (!fromPopState && pushedMenuHistoryRef.current && typeof window !== "undefined") {
      pushedMenuHistoryRef.current = false;
      if (window.history.state?.vsuBottomMenu) {
        window.history.back();
      }
    } else if (fromPopState) {
      pushedMenuHistoryRef.current = false;
    }
  }, []);

  const toggleMenu = useCallback(() => {
    if (menuOpen) {
      closeMenu(false);
    } else {
      if (typeof window !== "undefined") {
        window.history.pushState({ vsuBottomMenu: true }, "");
        pushedMenuHistoryRef.current = true;
      }
      setMenuOpen(true);
    }
  }, [menuOpen, closeMenu]);

  // Close menu whenever route changes
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (pushedMenuHistoryRef.current) {
        pushedMenuHistoryRef.current = false;
      }
      queueMicrotask(() => setMenuOpen(false));
    }
  }, [pathname]);

  // Listen to shop search mode toggle so BottomNav hides cleanly while searching
  useEffect(() => {
    const handleSearchMode = (e) => {
      const active = Boolean(e.detail?.active);
      setHiddenForSearch(active);
      if (active) {
        pushedMenuHistoryRef.current = false;
        setMenuOpen(false);
      }
    };
    window.addEventListener("vardhman-search-mode", handleSearchMode);
    return () => window.removeEventListener("vardhman-search-mode", handleSearchMode);
  }, []);

  // Close on Escape key & browser/phone Back button
  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        closeMenu(false);
        requestAnimationFrame(() => menuButtonRef.current?.focus());
      }
    };

    const handlePopState = () => {
      closeMenu(true);
    };

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [menuOpen, closeMenu]);

  if (hiddenForSearch) return null;

  const badgeCount = isHydrated ? totalItems : 0;

  return (
    <>
      {/* Backdrop scrim for outside tap */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            className="md:hidden fixed inset-0 z-40 bg-ink/25 backdrop-blur-[2px]"
            onClick={() => closeMenu(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <nav
        className="md:hidden fixed left-2.5 right-2.5 min-[360px]:left-3 min-[360px]:right-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 pointer-events-none"
        aria-label="Bottom navigation"
      >
        <div className="mx-auto max-w-[460px] flex flex-col items-end">
          {/* Rounded 4-column menu panel above the bottom bar (light cream/red theme) */}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                id="mobile-menu-panel"
                role="dialog"
                aria-modal="true"
                aria-label="More options"
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, scale: 0.92, y: 14 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, y: 0 }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.94, y: 10 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.22,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformOrigin: "bottom right" }}
                className="pointer-events-auto w-full mb-2.5 rounded-[24px] bg-surface border border-brand-line shadow-[0_12px_36px_rgba(17,17,17,0.14)] p-3.5 sm:p-4"
              >
                <div className="grid grid-cols-4 gap-x-2 gap-y-3.5">
                  {MENU_OPTIONS.map(({ key, href, label, Icon, isCart }) => (
                    <Link
                      key={key}
                      href={href}
                      onClick={() => {
                        pushedMenuHistoryRef.current = false;
                        setMenuOpen(false);
                      }}
                      className="group flex flex-col items-center gap-1.5 min-w-0 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 rounded-[14px]"
                    >
                      <span className="relative w-full max-w-[56px] aspect-square rounded-[16px] bg-tile border border-line group-hover:border-brand-line group-hover:bg-brand-tint flex items-center justify-center text-ink group-hover:text-brand transition-colors duration-150">
                        <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                        {isCart && badgeCount > 0 && (
                          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[10px] font-bold font-tabular flex items-center justify-center border border-surface leading-none">
                            {badgeCount > 99 ? "99+" : badgeCount}
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] font-medium text-body group-hover:text-ink text-center leading-tight line-clamp-2">
                        {label}
                      </span>
                    </Link>
                  ))}

                  {/* Log Out / Sign In option */}
                  {isHydrated && isSignedIn ? (
                    <button
                      type="button"
                      onClick={() => {
                        pushedMenuHistoryRef.current = false;
                        setMenuOpen(false);
                        signOut();
                      }}
                      className="group flex flex-col items-center gap-1.5 min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 rounded-[14px]"
                    >
                      <span className="w-full max-w-[56px] aspect-square rounded-[16px] bg-brand-tint border border-brand-line flex items-center justify-center text-brand group-hover:bg-brand group-hover:text-white transition-colors duration-150">
                        <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-semibold text-brand text-center leading-tight">
                        Log Out
                      </span>
                    </button>
                  ) : (
                    <Link
                      href={
                        pathname && pathname !== "/account"
                          ? `/account?next=${encodeURIComponent(pathname)}`
                          : "/account"
                      }
                      onClick={() => {
                        pushedMenuHistoryRef.current = false;
                        setMenuOpen(false);
                      }}
                      className="group flex flex-col items-center gap-1.5 min-w-0 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 rounded-[14px]"
                    >
                      <span className="w-full max-w-[56px] aspect-square rounded-[16px] bg-brand-tint border border-brand-line flex items-center justify-center text-brand group-hover:bg-brand group-hover:text-white transition-colors duration-150">
                        <LogIn size={20} strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-semibold text-brand text-center leading-tight">
                        Sign In
                      </span>
                    </Link>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom row: Pill (5 items) + Separate circular Menu button */}
          <div className="w-full flex items-center gap-2 min-[360px]:gap-2.5 pointer-events-none">
            {/* Main pill with 5 buttons: Home, Shop, Cart, Schools, Profile */}
            <div className="pointer-events-auto flex-1 min-w-0 h-[56px] min-[360px]:h-[60px] rounded-full bg-surface border border-brand shadow-[0_8px_28px_rgba(17,17,17,0.12)] p-1 flex items-center">
              {PILL_ITEMS.map(({ href, label, Icon, isCart }, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-label={
                      isCart && badgeCount > 0
                        ? `Cart (${badgeCount} items)`
                        : label
                    }
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      if (menuOpen) closeMenu(false);
                    }}
                    className={cn(
                      "relative flex-1 min-w-0 h-full rounded-full flex flex-col items-center justify-center select-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2",
                      isActive ? "text-white" : "text-muted hover:text-ink"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="bottom-nav-active-pill"
                        transition={prefersReducedMotion ? { duration: 0 } : PILL_SPRING}
                        className="absolute inset-0 rounded-full bg-brand"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 flex items-center justify-center">
                      <Icon
                        size={18}
                        strokeWidth={isActive ? 2.1 : 1.7}
                        aria-hidden="true"
                      />
                      {isCart && badgeCount > 0 && (
                        <span
                          className={cn(
                            "absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-bold font-tabular flex items-center justify-center leading-none border",
                            isActive
                              ? "bg-white text-brand border-brand"
                              : "bg-brand text-white border-surface"
                          )}
                        >
                          {badgeCount > 99 ? "99+" : badgeCount}
                        </span>
                      )}
                    </span>
                    <span className="relative z-10 text-[9px] min-[360px]:text-[10px] font-semibold leading-none mt-1 truncate max-w-full px-0.5">
                      {label}
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Separate circular Menu button (reference "+" placement, ☰ morphing smoothly to ×) */}
            <button
              ref={menuButtonRef}
              type="button"
              onClick={toggleMenu}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu-panel"
              className={cn(
                "pointer-events-auto shrink-0 w-[56px] h-[56px] min-[360px]:w-[60px] min-[360px]:h-[60px] rounded-full border border-brand shadow-[0_8px_28px_rgba(17,17,17,0.12)] flex items-center justify-center cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2",
                menuOpen
                  ? "bg-brand text-white"
                  : "bg-surface text-ink hover:text-brand"
              )}
            >
              <span
                className="relative w-5 h-5 flex items-center justify-center"
                aria-hidden="true"
              >
                <span
                  className={cn(
                    "absolute w-5 h-[2px] rounded-full bg-current transition-transform duration-250 ease-out",
                    menuOpen ? "translate-y-0 rotate-45" : "-translate-y-[6px]"
                  )}
                />
                <span
                  className={cn(
                    "absolute w-5 h-[2px] rounded-full bg-current transition-all duration-200 ease-out",
                    menuOpen ? "opacity-0 scale-x-0" : "opacity-100 scale-x-100"
                  )}
                />
                <span
                  className={cn(
                    "absolute w-5 h-[2px] rounded-full bg-current transition-transform duration-250 ease-out",
                    menuOpen ? "translate-y-0 -rotate-45" : "translate-y-[6px]"
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </nav>
    </>
  );
}
