"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Star, Heart, Shield, RotateCcw, Check, ShoppingCart } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import QtyStepper from "@/components/ui/QtyStepper";
import { productService } from "@/services/productService";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { cn } from "@/lib/cn";

export default function ProductDetailClient({ productId }) {
  const router = useRouter();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [qty, setQty] = useState(1);
  const { addToCart } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();
  const [added, setAdded] = useState(false);
  const addedTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError("");
      const res = await productService.getProductById(productId);
      if (!active) return;
      if (res.success && res.data) {
        setProduct(res.data);
        const firstVariant = res.data.variants?.[0];
        setSelectedSize(firstVariant?.size || res.data.sizes?.[0] || "");
        setSelectedColor(firstVariant?.color || res.data.colors?.[0] || "");
      } else {
        setError(res.error?.message || "Product not found.");
      }
      setLoading(false);
    })();
    return () => {
      active = false;
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    };
  }, [productId]);

  const activeVariant = useMemo(() => {
    if (!product?.variants?.length) return null;
    return (
      product.variants.find(
        (v) =>
          String(v.size) === String(selectedSize) &&
          (!selectedColor || v.color === selectedColor)
      ) ||
      product.variants.find((v) => String(v.size) === String(selectedSize)) ||
      product.variants[0]
    );
  }, [product, selectedSize, selectedColor]);

  const wishlisted = product ? isWishlisted(product.id) : false;

  const displayPrice = activeVariant?.price ?? product?.price ?? 0;
  const displayMrp = activeVariant?.mrp ?? product?.mrp ?? displayPrice;
  const inStock = activeVariant
    ? activeVariant.available > 0
    : product?.inStock !== false;

  const handleAddToCart = () => {
    if (!product || !inStock) return;
    addToCart(
      product,
      activeVariant?.size || selectedSize || product.sizes?.[0] || "Standard",
      product.schoolName || product.schoolBadges?.[0] || "",
      qty
    );
    setAdded(true);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setAdded(false), 2000);
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="aspect-square bg-tile rounded-card animate-pulse" />
          <div className="space-y-4">
            <div className="h-6 w-32 bg-tile rounded animate-pulse" />
            <div className="h-10 w-3/4 bg-tile rounded animate-pulse" />
            <div className="h-24 w-full bg-tile rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-ink">Product not found</h1>
        <p className="text-sm text-muted">{error || "This uniform is no longer available."}</p>
        <Link
          href="/shop"
          className="inline-block px-6 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-6 md:py-10 space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-ink transition"
        >
          <ArrowLeft size={16} />
          Back to catalog
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start">
        <div className="bg-surface border border-line rounded-card p-6 md:p-8 flex items-center justify-center relative aspect-square shadow-soft">
          {(product.schoolTag || product.schoolBadges?.[0]) && (
            <span className="absolute top-4 left-4 z-10 px-2.5 py-1 text-xs font-bold uppercase tracking-wider bg-ink text-white rounded-[4px]">
              {product.schoolTag || product.schoolBadges[0]}
            </span>
          )}

          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            className="motion-btn absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-surface border border-line flex items-center justify-center text-ink hover:text-brand shadow-soft"
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart
              size={18}
              className={wishlisted ? "fill-brand text-brand" : "text-muted"}
            />
          </button>

          <div className="relative w-full h-full max-w-sm max-h-sm bg-tile rounded-btn border border-line/60 p-4 flex items-center justify-center">
            {product.image ? (
              <ProductImage
                src={product.image}
                alt={product.name}
                fill
                className="object-contain"
                priority
              />
            ) : (
              <span className="text-sm text-muted">No product image</span>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {product.rating != null && (
                <>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-warning-tint text-warning text-xs font-bold">
                    <Star size={12} className="fill-amber-500 text-amber-500" />
                    {product.rating}
                  </span>
                  {product.reviews > 0 && (
                    <span className="text-xs text-muted">
                      ({product.reviews} verified reviews)
                    </span>
                  )}
                </>
              )}
              <span
                className={cn(
                  "text-xs font-semibold",
                  inStock ? "text-success" : "text-brand"
                )}
              >
                {inStock
                  ? activeVariant && activeVariant.available <= 5
                    ? `● Only ${activeVariant.available} left`
                    : "● In Stock"
                  : "● Out of Stock"}
              </span>
            </div>

            <h1 className="font-serif text-2xl md:text-3xl font-bold text-ink leading-tight">
              {product.name}
            </h1>
            <p className="text-xs text-muted mt-1">
              {product.schoolName}
              {product.classRange ? ` · Prescribed for Class ${product.classRange}` : ""}
            </p>
          </div>

          <div className="flex items-baseline gap-3 pb-4 border-b border-line">
            <span className="text-2xl font-bold text-ink font-tabular">
              ₹{displayPrice.toLocaleString("en-IN")}
            </span>
            {displayMrp > displayPrice && (
              <>
                <span className="text-sm text-muted line-through font-tabular">
                  ₹{displayMrp.toLocaleString("en-IN")}
                </span>
                <span className="text-xs font-bold text-brand uppercase tracking-wider font-tabular">
                  Save ₹{(displayMrp - displayPrice).toLocaleString("en-IN")}
                </span>
              </>
            )}
          </div>

          {product.description && (
            <p className="text-xs md:text-sm text-body leading-relaxed">
              {product.description}
            </p>
          )}

          {product.colors?.length > 1 && (
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-ink block">
                Select Color:
              </span>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={cn(
                      "motion-btn min-w-[44px] px-3 h-9 rounded-btn border text-xs font-bold",
                      selectedColor === c
                        ? "border-brand bg-brand-tint text-brand ring-1 ring-brand"
                        : "border-line bg-surface text-ink hover:border-line-strong"
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.sizes?.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-ink">
                  Select Size:
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={cn(
                      "motion-btn min-w-[44px] px-3 h-10 rounded-btn border text-xs font-bold uppercase whitespace-nowrap",
                      selectedSize === sz
                        ? "border-brand bg-brand-tint text-brand ring-1 ring-brand"
                        : "border-line bg-surface text-ink hover:border-line-strong hover:bg-tile"
                    )}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              <span className="text-xs font-bold uppercase tracking-wider text-ink">
                Quantity:
              </span>
              <QtyStepper
                value={qty}
                onChange={(next) =>
                  setQty(activeVariant ? Math.min(Math.max(1, next), Math.max(1, activeVariant.available)) : next)
                }
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={!inStock}
                onClick={handleAddToCart}
                aria-live="polite"
                className="motion-btn flex-1 py-3 px-6 rounded-btn bg-ink text-white font-bold text-xs uppercase tracking-wider hover:bg-black flex items-center justify-center gap-2 shadow-soft disabled:opacity-50"
              >
                {added ? (
                  <>
                    <Check size={16} strokeWidth={2.5} />
                    ADDED TO CART
                  </>
                ) : (
                  <>
                    <ShoppingCart size={16} />
                    {inStock
                      ? `ADD TO CART · ₹${(displayPrice * qty).toLocaleString("en-IN")}`
                      : "OUT OF STOCK"}
                  </>
                )}
              </button>

              <Link
                href="/cart"
                className="motion-btn py-3 px-6 rounded-btn border border-line-strong bg-surface text-ink font-bold text-xs uppercase tracking-wider hover:bg-tile flex items-center justify-center shadow-soft"
              >
                VIEW CART
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-line text-xs text-muted">
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-brand shrink-0" />
              <span>Official Institutional Crest</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw size={16} className="text-brand shrink-0" />
              <span>7-Day Doorstep Exchange</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
