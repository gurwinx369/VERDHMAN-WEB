"use client";

import Link from "next/link";
import { Heart, ShoppingCart, School } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { formatPrice, calculateSavings } from "@/lib/format";
import { cn } from "@/lib/cn";

export default function ProductCard({
  product,
  badge,
  badgeColor,
  showClassRange = true,
  priority = false,
  loading,
}) {
  const { addToCart } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();

  if (!product) return null;

  const classLabel = product.classRange?.trim() || null;
  const activeBadge =
    badge || (product.inSet ? "IN SET" : showClassRange ? classLabel : null);
  const wishlisted = isWishlisted(product.id);

  const rawSchool = (product.schoolName || product.schoolTag || "").trim();
  const isUniversal =
    !rawSchool ||
    rawSchool.toLowerCase() === "universal" ||
    rawSchool.toLowerCase() === "universal standard";
  const schoolDisplay = isUniversal ? "For all schools" : rawSchool;

  const { savings, hasDiscount } = calculateSavings(product.price, product.mrp);

  const isBlackBadge =
    badgeColor === "ink" ||
    activeBadge === "IN SET";

  return (
    <div className="group motion-card relative bg-surface border border-line rounded-card overflow-hidden flex flex-col justify-between p-2.5 sm:p-3 hover:border-line-strong">
      {/* Top Image area: bg-tile with a border-line border so white shirts stay visible */}
      <div className="motion-card-media relative w-full aspect-square bg-tile rounded-[10px] overflow-hidden flex items-center justify-center mb-2.5 border border-line">
        {/* Top-left Badge (class range) */}
        {activeBadge && (
          <span
            className={cn(
              "absolute top-2 left-2 z-10 max-w-[calc(100%-3rem)] truncate px-2 py-0.5 text-[9px] sm:text-[10px] font-bold tracking-wide rounded-[4px] shadow-xs",
              isBlackBadge
                ? "bg-ink text-white uppercase"
                : "bg-brand text-white"
            )}
            title={activeBadge}
          >
            {activeBadge}
          </span>
        )}

        {/* Top-right Wishlist Heart Button: circle in bg-surface with border-line */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product);
          }}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="motion-btn absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-surface border border-line flex items-center justify-center text-muted hover:text-brand shadow-xs"
        >
          <Heart
            size={13}
            strokeWidth={1.8}
            className={cn(
              "transition-colors",
              wishlisted ? "fill-brand text-brand" : "text-muted hover:text-brand"
            )}
          />
        </button>

        {/* Product Image Link */}
        <Link
          href={`/product/${product.id}`}
          className="block w-full h-full relative p-3"
        >
          <ProductImage
            src={product.image}
            alt={product.name}
            fill
            priority={priority}
            loading={loading}
            sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
            className="object-contain p-2"
          />
        </Link>
      </div>

      {/* Product Details */}
      <div className="flex flex-col flex-1 justify-between gap-2">
        <div>
          {/* Title */}
          <Link
            href={`/product/${product.id}`}
            className="block font-semibold text-xs sm:text-sm text-ink line-clamp-2 hover:text-brand transition duration-150 leading-snug"
            title={product.name}
          >
            {product.name}
          </Link>

          {/* School name */}
          <p
            className="flex items-center gap-1 text-[11px] text-muted mt-1 min-w-0"
            title={schoolDisplay}
          >
            <School size={12} strokeWidth={1.8} className="shrink-0 text-brand" aria-hidden="true" />
            <span className="truncate">{schoolDisplay}</span>
          </p>

          {/* Rating (shown only when backend supplies a real rating) */}
          {product.rating != null && (
            <div className="flex items-center gap-1 mt-1">
              <span className="text-[10px] font-bold text-brand flex items-center gap-0.5">
                ★ {product.rating}
              </span>
            </div>
          )}

          {/* Price, MRP & Save ₹X */}
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mt-1.5">
            <span className="text-base sm:text-lg font-bold text-ink font-tabular leading-tight">
              {formatPrice(product.price)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-[11px] text-muted line-through font-tabular">
                  {formatPrice(product.mrp)}
                </span>
                <span className="text-[10px] sm:text-[11px] font-bold text-success font-tabular whitespace-nowrap">
                  Save {formatPrice(savings)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Black ADD TO CART button with cart icon: bg-ink text-white */}
        <button
          type="button"
          disabled={product.inStock === false}
          onClick={() =>
            addToCart(product, product.sizes?.[0] || "30", product.schoolName || "")
          }
          className="motion-btn w-full mt-1 bg-ink hover:bg-brand text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-wider py-2 px-2.5 rounded-btn flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-50"
        >
          <ShoppingCart size={13} strokeWidth={2} />
          {product.inStock === false ? "OUT OF STOCK" : "ADD TO CART"}
        </button>
      </div>
    </div>
  );
}
