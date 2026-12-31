"use client";

import Link from "next/link";
import { ArrowLeft, Heart } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import { useWishlist } from "@/context/WishlistContext";

export default function WishlistPage() {
  const { wishlist } = useWishlist();

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-6 md:py-10 space-y-6">
      <div className="flex items-center justify-between border-b border-line pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/account"
            className="w-9 h-9 rounded-full border border-line bg-surface flex items-center justify-center text-ink hover:text-brand hover:bg-tile transition"
            aria-label="Back to Account"
          >
            <ArrowLeft size={18} strokeWidth={1.8} />
          </Link>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
              My Wishlist
            </h1>
            <p className="text-xs text-muted">
              Saved items for upcoming terms and seasonal uniform changes.
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold text-muted bg-surface border border-line px-3 py-1 rounded-full">
          {wishlist.length} items saved
        </span>
      </div>

      {wishlist.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {wishlist.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-surface border border-line rounded-card p-8 shadow-soft">
          <Heart size={40} className="mx-auto text-muted mb-3" />
          <h2 className="text-lg font-bold text-ink">Your wishlist is empty</h2>
          <p className="text-xs text-muted mt-1">
            Tap the heart icon on any uniform to save it here.
          </p>
          <Link
            href="/shop"
            className="inline-block mt-5 px-6 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark"
          >
            Browse Uniforms
          </Link>
        </div>
      )}
    </div>
  );
}
