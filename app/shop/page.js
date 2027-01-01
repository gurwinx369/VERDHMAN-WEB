"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Zap, LayoutGrid, Check, Search, School } from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import Chips from "@/components/ui/Chips";
import SearchBar from "@/components/ui/SearchBar";
import ProductCard from "@/components/product/ProductCard";
import ProductImage from "@/components/ui/ProductImage";
import { productService } from "@/services/productService";
import { contentService } from "@/services/contentService";
import { isMockMode } from "@/services/apiClient";
import { useCart } from "@/context/CartContext";
import { formatPrice, calculateSavings } from "@/lib/format";

const SHOP_TABS = [
  { id: "for-you", label: "FOR YOU" },
  { id: "primary", label: "PRIMARY (I–V)" },
  { id: "middle", label: "MIDDLE (VI–VIII)" },
  { id: "secondary", label: "SECONDARY (IX–X)" },
  { id: "senior", label: "SENIOR (XI–XII)" },
];

function getSchoolDisplay(product) {
  const rawSchool = (product?.schoolName || product?.schoolTag || "").trim();
  const isUniversal =
    !rawSchool ||
    rawSchool.toLowerCase() === "universal" ||
    rawSchool.toLowerCase() === "universal standard";
  return isUniversal ? "For all schools" : rawSchool;
}

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const categoryParam = searchParams.get("category");

  const [activeTab, setActiveTab] = useState("for-you");
  const [internalCategory, setInternalCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isSearchMode, setIsSearchMode] = useState(false);

  // Main catalog state
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([{ id: "all", label: "ALL ITEMS" }]);
  const [bundleOffer, setBundleOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search suggestion state (real backend queries)
  const [suggestions, setSuggestions] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  const { addToCart } = useCart();
  const [bundleAdded, setBundleAdded] = useState(false);
  const bundleTimerRef = useRef(null);
  const searchInputRef = useRef(null);
  const pushedHistoryRef = useRef(false);

  const activeCategory = categoryParam || internalCategory;

  // Broadcast search mode so BottomNav hides cleanly
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("vardhman-search-mode", { detail: { active: isSearchMode } })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent("vardhman-search-mode", { detail: { active: false } })
      );
    };
  }, [isSearchMode]);

  const enterSearchMode = useCallback(() => {
    setIsSearchMode((prev) => {
      if (!prev && typeof window !== "undefined") {
        window.history.pushState({ vsuSearchMode: true }, "");
        pushedHistoryRef.current = true;
      }
      return true;
    });
    // Ensure keyboard opens immediately on mobile tap
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  }, []);

  const exitSearchMode = useCallback((fromPopState = false) => {
    setIsSearchMode(false);
    setSearchQuery("");
    setDebouncedQuery("");
    setSuggestions([]);
    setSearchError("");
    searchInputRef.current?.blur();
    if (!fromPopState && pushedHistoryRef.current && typeof window !== "undefined") {
      pushedHistoryRef.current = false;
      if (window.history.state?.vsuSearchMode) {
        window.history.back();
      }
    } else if (fromPopState) {
      pushedHistoryRef.current = false;
    }
  }, []);

  // Browser / phone hardware Back button exits search mode cleanly
  useEffect(() => {
    if (!isSearchMode) return;
    const handlePopState = () => {
      exitSearchMode(true);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [isSearchMode, exitSearchMode]);

  // Debounce search query
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Load categories & bundle once
  useEffect(() => {
    let active = true;
    productService.getCategories().then((res) => {
      if (!active || !res.success || !Array.isArray(res.data)) return;
      setCategories([
        { id: "all", label: "ALL ITEMS" },
        ...res.data.map((c) => ({ id: c.slug, label: c.label })),
      ]);
    });
    contentService.getBundles().then((res) => {
      if (!active || !res.success || !Array.isArray(res.data) || !res.data[0]) return;
      setBundleOffer(res.data[0]);
    });
    return () => {
      active = false;
      if (bundleTimerRef.current) clearTimeout(bundleTimerRef.current);
    };
  }, []);

  // Load main catalog (independent of active search typing)
  useEffect(() => {
    let active = true;
    const params = { limit: 48 };
    if (activeCategory && activeCategory !== "all") params.category = activeCategory;
    if (activeTab !== "for-you") params.stage = activeTab;

    (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError("");
      const res = await productService.getProducts(params);
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        setProducts(res.data);
      } else {
        setError(res.error?.message || "Could not load catalog.");
        setProducts([]);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [activeCategory, activeTab]);

  // Fetch real backend search suggestions while typing in search mode
  useEffect(() => {
    if (!isSearchMode) return;
    let active = true;

    (async () => {
      await Promise.resolve();
      if (!active) return;

      if (!debouncedQuery) {
        setSuggestions([]);
        setSearchLoading(false);
        setSearchError("");
        return;
      }

      setSearchLoading(true);
      setSearchError("");
      const res = await productService.getProducts({
        query: debouncedQuery,
        limit: 20,
      });
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        setSuggestions(res.data);
      } else {
        setSuggestions([]);
        setSearchError(res.error?.message || "Could not search uniforms.");
      }
      setSearchLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [isSearchMode, debouncedQuery]);

  const handleCategoryChange = (catId) => {
    setInternalCategory(catId);
    if (catId === "all") {
      router.replace("/shop", { scroll: false });
    } else {
      router.replace(`/shop?category=${encodeURIComponent(catId)}`, { scroll: false });
    }
  };

  const handleAddBundle = () => {
    if (!bundleOffer) return;
    const bundleItems = Array.isArray(bundleOffer.items) ? bundleOffer.items : [];
    if (isMockMode() || bundleItems.length === 0) {
      addToCart(
        {
          id: bundleOffer.id || "bundle-complete-4pc",
          name: bundleOffer.title || bundleOffer.name,
          price: bundleOffer.price,
          mrp: bundleOffer.mrp,
          image: bundleOffer.image,
        },
        "Standard Set",
        bundleOffer.school?.name || ""
      );
    } else {
      for (const bi of bundleItems) {
        if (bi.product) {
          addToCart(
            bi.product,
            bi.product.sizes?.[0] || "Standard",
            bundleOffer.school?.name || "",
            Number(bi.qty) || 1
          );
        }
      }
    }
    setBundleAdded(true);
    if (bundleTimerRef.current) clearTimeout(bundleTimerRef.current);
    bundleTimerRef.current = setTimeout(() => setBundleAdded(false), 2000);
  };

  const isTypingPending =
    isSearchMode && searchQuery.trim().length > 0 && searchQuery.trim() !== debouncedQuery;
  const showSearchLoading = searchLoading || isTypingPending;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-3 sm:px-4 md:px-6 lg:px-10 py-4 sm:py-6 md:py-8 space-y-5 bg-paper text-ink">
      {/* Search Bar */}
      <div>
        <SearchBar
          inputRef={searchInputRef}
          value={searchQuery}
          onChange={(val) => {
            if (!isSearchMode) enterSearchMode();
            setSearchQuery(val);
          }}
          onFocus={enterSearchMode}
          onKeyDown={(e) => {
            if (e.key === "Escape" && isSearchMode) {
              exitSearchMode(false);
            }
          }}
          onClear={() => {
            setSearchQuery("");
            setDebouncedQuery("");
            setSuggestions([]);
            searchInputRef.current?.focus();
          }}
          showBack={isSearchMode}
          onBack={() => exitSearchMode(false)}
          showFilter={!isSearchMode}
          placeholder="Search shirts, trousers, school name..."
        />
      </div>

      {/* Dedicated Search Mode View: hides Tabs, heading, count, banner, chips, grid & bottom nav */}
      {isSearchMode ? (
        <section
          aria-label="Search suggestions"
          aria-live="polite"
          className="space-y-3 min-h-[60vh] pb-8"
        >
          {!searchQuery.trim() ? (
            <div className="bg-surface border border-line rounded-card p-8 text-center shadow-soft space-y-2">
              <div className="w-11 h-11 rounded-full bg-tile border border-line text-muted mx-auto flex items-center justify-center">
                <Search size={18} strokeWidth={1.8} />
              </div>
              <p className="text-sm font-bold text-ink">Search school uniforms</p>
              <p className="text-xs text-muted">
                Type shirt, trouser, socks, or school name to see live results.
              </p>
            </div>
          ) : showSearchLoading ? (
            <div className="bg-surface border border-line rounded-card divide-y divide-line overflow-hidden shadow-soft">
              {[1, 2, 3].map((n) => (
                <div key={n} className="flex items-center gap-3 p-3 animate-pulse">
                  <div className="w-14 h-14 rounded-btn bg-tile shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-2/3 bg-tile rounded" />
                    <div className="h-3 w-1/2 bg-tile rounded" />
                    <div className="h-3.5 w-20 bg-tile rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : searchError ? (
            <div className="bg-surface border border-brand-line rounded-card p-8 text-center shadow-soft space-y-1">
              <p className="text-sm font-bold text-ink">Could not search uniforms</p>
              <p className="text-xs text-muted">{searchError}</p>
            </div>
          ) : suggestions.length > 0 ? (
            <div className="bg-surface border border-line rounded-card divide-y divide-line overflow-hidden shadow-soft">
              {suggestions.map((item) => {
                const { savings, hasDiscount } = calculateSavings(item.price, item.mrp);
                const schoolDisplay = getSchoolDisplay(item);
                return (
                  <Link
                    key={item.id}
                    href={`/product/${item.id}`}
                    onClick={() => {
                      pushedHistoryRef.current = false;
                      setIsSearchMode(false);
                    }}
                    className="flex items-center gap-3 p-3 hover:bg-tile/70 transition-colors"
                  >
                    <div className="relative w-14 h-14 rounded-btn bg-tile border border-line overflow-hidden shrink-0 flex items-center justify-center">
                      <ProductImage
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="56px"
                        className="object-contain p-1"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-ink truncate">
                        {item.name}
                      </p>
                      <p className="flex items-center gap-1 text-[11px] text-muted min-w-0">
                        <School size={11} strokeWidth={1.8} className="shrink-0 text-brand" aria-hidden="true" />
                        <span className="truncate">{schoolDisplay}</span>
                        {item.classRange && (
                          <span className="shrink-0 text-muted">
                            · {item.classRange}
                          </span>
                        )}
                      </p>
                      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 pt-0.5">
                        <span className="text-sm font-bold text-ink font-tabular">
                          {formatPrice(item.price)}
                        </span>
                        {hasDiscount && (
                          <>
                            <span className="text-[11px] text-muted line-through font-tabular">
                              {formatPrice(item.mrp)}
                            </span>
                            <span className="text-[10px] font-bold text-success font-tabular whitespace-nowrap">
                              Save {formatPrice(savings)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="bg-surface border border-line rounded-card p-10 text-center shadow-soft space-y-1.5">
              <p className="text-base font-bold text-ink">No results</p>
              <p className="text-xs text-muted">
                No uniforms matched &ldquo;{debouncedQuery}&rdquo;. Try another keyword.
              </p>
            </div>
          )}
        </section>
      ) : (
        <>
          <div>
            <Tabs
              tabs={SHOP_TABS}
              activeTab={activeTab}
              onChange={setActiveTab}
              layoutId="shop-tab"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-ink min-w-0">
              Complete Uniforms Catalog
            </h1>
            <div className="flex items-center gap-1.5 text-xs text-muted shrink-0">
              <LayoutGrid size={16} strokeWidth={1.8} />
              <span className="font-tabular font-medium">
                {loading ? "..." : `${products.length} items`}
              </span>
            </div>
          </div>

          {bundleOffer && (
            <div className="bg-surface border border-line rounded-card p-3 sm:p-4 flex items-center justify-between gap-3 shadow-soft">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-brand-tint text-brand flex items-center justify-center shrink-0 border border-brand-line">
                  <Zap size={16} className="fill-brand" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-ink truncate">
                    {bundleOffer.title || bundleOffer.name} ·{" "}
                    <span className="font-bold font-tabular text-ink">
                      {formatPrice(bundleOffer.price)}
                    </span>{" "}
                    {bundleOffer.mrp > bundleOffer.price && (
                      <span className="text-[11px] text-muted line-through font-tabular">
                        {formatPrice(bundleOffer.mrp)}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddBundle}
                className="motion-btn shrink-0 px-4 py-1.5 sm:py-2 rounded-btn bg-brand text-white font-bold text-[11px] uppercase tracking-wider hover:bg-brand-dark shadow-xs"
              >
                {bundleAdded ? (
                  <span className="flex items-center gap-1">
                    <Check size={13} strokeWidth={2.5} />
                    ADDED
                  </span>
                ) : (
                  "ADD SET"
                )}
              </button>
            </div>
          )}

          <div>
            <Chips
              chips={categories}
              activeChip={activeCategory}
              onChange={handleCategoryChange}
              layoutId="shop-category"
            />
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-surface border border-line rounded-card p-3 h-72 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-16 bg-surface border border-line rounded-card p-8 shadow-soft">
              <p className="text-lg font-bold text-ink">Could not load uniforms</p>
              <p className="text-xs text-muted mt-1">{error}</p>
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5 pb-20 md:pb-0">
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  loading={index < 4 ? "eager" : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-surface border border-line rounded-card p-8 shadow-soft">
              <p className="text-lg font-bold text-ink">No uniforms found</p>
              <p className="text-xs text-muted mt-1">
                {activeCategory !== "all" || activeTab !== "for-you"
                  ? "Try selecting a different category filter."
                  : "Published school uniforms will appear here once approved."}
              </p>
              {(activeCategory !== "all" || activeTab !== "for-you") && (
                <button
                  type="button"
                  onClick={() => {
                    handleCategoryChange("all");
                    setActiveTab("for-you");
                  }}
                  className="motion-btn mt-4 px-4 py-2 rounded-btn bg-ink text-white text-xs font-bold uppercase tracking-wider hover:bg-brand"
                >
                  Reset Filters
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper" />}>
      <ShopContent />
    </Suspense>
  );
}
