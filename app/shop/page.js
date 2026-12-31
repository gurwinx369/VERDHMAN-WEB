"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Zap, LayoutGrid, Check } from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import Chips from "@/components/ui/Chips";
import SearchBar from "@/components/ui/SearchBar";
import ProductCard from "@/components/product/ProductCard";
import { productService } from "@/services/productService";
import { contentService } from "@/services/contentService";
import { isMockMode } from "@/services/apiClient";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/format";

const SHOP_TABS = [
  { id: "for-you", label: "FOR YOU" },
  { id: "primary", label: "PRIMARY (I–V)" },
  { id: "middle", label: "MIDDLE (VI–VIII)" },
  { id: "secondary", label: "SECONDARY (IX–X)" },
  { id: "senior", label: "SENIOR (XI–XII)" },
];

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const categoryParam = searchParams.get("category");

  const [activeTab, setActiveTab] = useState("for-you");
  const [internalCategory, setInternalCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([{ id: "all", label: "ALL ITEMS" }]);
  const [bundleOffer, setBundleOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { addToCart } = useCart();
  const [bundleAdded, setBundleAdded] = useState(false);
  const bundleTimerRef = useRef(null);

  const activeCategory = categoryParam || internalCategory;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 280);
    return () => clearTimeout(t);
  }, [searchQuery]);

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

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = { limit: 48 };
    if (activeCategory && activeCategory !== "all") params.category = activeCategory;
    if (debouncedQuery) params.query = debouncedQuery;
    if (activeTab !== "for-you") params.stage = activeTab;

    productService.getProducts(params).then((res) => {
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        setProducts(res.data);
      } else {
        setError(res.error?.message || "Could not load catalog.");
        setProducts([]);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [activeCategory, debouncedQuery, activeTab]);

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

  return (
    <div className="mx-auto w-full max-w-[1280px] px-3 sm:px-4 md:px-6 lg:px-10 py-4 sm:py-6 md:py-8 space-y-5 bg-paper text-ink">
      <div>
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={() => setSearchQuery("")}
          placeholder="Search shirts, trousers, school name..."
        />
      </div>

      <div>
        <Tabs
          tabs={SHOP_TABS}
          activeTab={activeTab}
          onChange={setActiveTab}
          layoutId="shop-tab"
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-ink">
          Complete Uniforms Catalog
        </h1>
        <div className="flex items-center gap-1.5 text-xs text-muted">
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
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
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
            {activeCategory !== "all" || searchQuery || activeTab !== "for-you"
              ? "Try adjusting your search query or selecting a different category filter."
              : "Published school uniforms will appear here once approved."}
          </p>
          {(activeCategory !== "all" || searchQuery || activeTab !== "for-you") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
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
