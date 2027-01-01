"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MapPin, Tag, ArrowRight, ShoppingBag, Trash2, Heart } from "lucide-react";
import QtyStepper from "@/components/ui/QtyStepper";
import ProductImage from "@/components/ui/ProductImage";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useProfile } from "@/context/ProfileContext";
import { useAuth } from "@/context/AuthContext";
import { isMockMode } from "@/services/apiClient";
import { orderService } from "@/services/orderService";
import { addressService } from "@/services/addressService";
import { formatPrice, calculateSavings } from "@/lib/format";

export default function CartPage() {
  const { cart, setQty, removeFromCart, subtotal, totalItems, savings } = useCart();
  const { toggleWishlist } = useWishlist();
  const { profile } = useProfile();
  const { isSignedIn } = useAuth();
  const mock = isMockMode();

  const [voucherCode, setVoucherCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [voucherError, setVoucherError] = useState("");
  const [showVoucherInput, setShowVoucherInput] = useState(false);
  const [quote, setQuote] = useState(null);
  const [selectedAddress, setSelectedAddress] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) setSelectedAddress(addressService.getSelectedAddressData());
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (mock || !isSignedIn || cart.length === 0) {
      Promise.resolve().then(() => {
        if (active) setQuote(null);
      });
      return () => {
        active = false;
      };
    }
    const items = cart
      .filter((i) => i.variantId && /^[0-9a-f-]{36}$/i.test(i.variantId))
      .map((i) => ({ variantId: i.variantId, qty: i.qty }));
    if (items.length === 0) return;

    orderService
      .quoteCheckout({
        items,
        couponCode: appliedCoupon || undefined,
        pincode: selectedAddress?.pincode || undefined,
      })
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setQuote(res.data);
          if (appliedCoupon && (res.data.discount || 0) === 0) {
            setVoucherError("Coupon is not applicable to this cart.");
          } else {
            setVoucherError("");
          }
        } else if (appliedCoupon) {
          setVoucherError(res.error?.message || "Invalid coupon code.");
          setAppliedCoupon("");
        }
      });
    return () => {
      active = false;
    };
  }, [mock, isSignedIn, cart, appliedCoupon, selectedAddress?.pincode]);

  const handleApplyVoucher = (e) => {
    e.preventDefault();
    const code = voucherCode.trim().toUpperCase();
    if (!code) {
      setVoucherError("Enter a coupon code.");
      return;
    }
    if (mock) {
      if (code === "WELCOME10") {
        setAppliedCoupon(code);
        setVoucherError("");
      } else {
        setVoucherError("Invalid code. Try WELCOME10 for 10% off!");
      }
      return;
    }
    setAppliedCoupon(code);
    setVoucherError("");
  };

  const voucherDiscount = mock
    ? appliedCoupon === "WELCOME10"
      ? Math.round(subtotal * 0.1)
      : 0
    : Number(quote?.discount || 0);
  const deliveryFee = quote ? Number(quote.deliveryFee || 0) : 0;
  const finalTotal = quote ? Number(quote.total || 0) : Math.max(0, subtotal - voucherDiscount);
  const totalCalculatedSavings = Math.max(0, savings + voucherDiscount);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-6 md:py-10 space-y-6 bg-paper text-ink">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
          My Cart ({totalItems} {totalItems === 1 ? "item" : "items"})
        </h1>
        {totalCalculatedSavings > 0 && (
          <span className="text-xs md:text-sm font-semibold text-success bg-success-tint px-3 py-1 rounded-pill border border-green-200 font-tabular">
            Total Savings: {formatPrice(totalCalculatedSavings)}
          </span>
        )}
      </div>

      <div className="bg-surface border border-line rounded-card p-3 md:p-4 flex items-center justify-between shadow-soft">
        <div className="flex items-center gap-2.5 min-w-0">
          <MapPin size={18} className="text-brand shrink-0" />
          <p className="text-xs md:text-sm text-ink truncate">
            {selectedAddress ? (
              <>
                Deliver to <span className="font-bold">{selectedAddress.fullName}</span>,{" "}
                <span className="text-muted">
                  {selectedAddress.line || `${selectedAddress.houseNo}, ${selectedAddress.streetArea}`} ({selectedAddress.pincode})
                </span>
              </>
            ) : (
              <>
                {profile?.name ? `Hello ${profile.name} — ` : ""}Select a Bathinda delivery address at checkout
              </>
            )}
          </p>
        </div>
        <Link
          href="/checkout/address"
          className="text-xs font-bold text-brand uppercase tracking-wider hover:text-brand-dark hover:underline shrink-0 ml-3"
        >
          Change
        </Link>
      </div>

      {cart.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-2 space-y-4">
            {cart.map((item) => {
              const itemTotal = item.price * item.qty;
              const { discountPercent, hasDiscount } = calculateSavings(item.price, item.mrp);
              const itemKey = item.variantId || `${item.id}-${item.size}`;

              return (
                <div
                  key={itemKey}
                  className="bg-surface border border-line rounded-card p-4 md:p-5 flex flex-col justify-between gap-4 shadow-soft hover:shadow-card hover:border-line-strong transition duration-200"
                >
                  <div className="flex gap-4">
                    <div className="relative w-20 h-20 md:w-24 md:h-24 bg-tile rounded-btn overflow-hidden shrink-0 border border-line flex items-center justify-center">
                      {item.image ? (
                        <ProductImage
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-contain p-2"
                        />
                      ) : (
                        <span className="text-[10px] text-muted">No photo</span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-sm md:text-base font-bold text-ink leading-snug">
                            {item.name}
                          </h2>
                          <p className="text-xs text-muted mt-0.5">
                            {item.school || "Prescribed School Uniform"} · Size {item.size}
                            {item.color && item.color !== "Default" ? ` · ${item.color}` : ""}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-bold text-sm md:text-base text-ink font-tabular">
                            {formatPrice(itemTotal)}
                          </span>
                          {item.qty > 1 && (
                            <p className="text-[11px] text-muted font-tabular">
                              ({formatPrice(item.price)} each)
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        {hasDiscount && (
                          <span className="px-1.5 py-0.5 rounded-sm bg-success-tint text-success font-semibold text-[10px] border border-green-200 font-tabular">
                            {discountPercent}% off
                          </span>
                        )}
                        {(item.unavailable || item.exceedsStock) && (
                          <span className="text-[11px] font-semibold text-brand">
                            {item.unavailable
                              ? "Item unavailable"
                              : `Only ${item.available} available`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3">
                    <QtyStepper
                      value={item.qty}
                      onChange={(newQty) => setQty(item.id, item.size, newQty, item.variantId)}
                      size="sm"
                    />

                    <div className="flex items-center gap-3 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id, item.size, item.variantId)}
                        className="text-muted hover:text-brand transition flex items-center gap-1"
                      >
                        <Trash2 size={13} />
                        Remove
                      </button>
                      <span className="text-line">|</span>
                      <button
                        type="button"
                        onClick={() => {
                          toggleWishlist(item);
                          removeFromCart(item.id, item.size, item.variantId);
                        }}
                        className="text-muted hover:text-brand transition flex items-center gap-1"
                      >
                        <Heart size={13} />
                        Move to Wishlist
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:sticky lg:top-24 space-y-4">
            <div className="bg-surface border border-line rounded-card p-5 md:p-6 space-y-4 shadow-soft">
              <h2 className="text-lg font-bold text-ink border-b border-line pb-3">
                Price Details
              </h2>

              <div className="space-y-2.5 text-xs md:text-sm">
                <div className="flex justify-between text-muted">
                  <span>Subtotal ({totalItems} items)</span>
                  <span className="text-ink font-medium font-tabular">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-muted">
                  <span>Delivery</span>
                  <span className="text-success font-bold uppercase font-tabular">
                    {deliveryFee > 0 ? formatPrice(deliveryFee) : "FREE"}
                  </span>
                </div>

                {voucherDiscount > 0 && (
                  <div className="flex justify-between text-success font-medium">
                    <span>Coupon ({appliedCoupon})</span>
                    <span className="font-tabular">-{formatPrice(voucherDiscount)}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-line">
                {!showVoucherInput && !appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => setShowVoucherInput(true)}
                    className="flex items-center justify-between w-full text-xs font-semibold text-brand hover:text-brand-dark hover:underline"
                  >
                    <span className="flex items-center gap-1.5">
                      <Tag size={14} />
                      Apply coupon
                    </span>
                    <span>›</span>
                  </button>
                ) : (
                  <form onSubmit={handleApplyVoucher} className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={voucherCode}
                        onChange={(e) => setVoucherCode(e.target.value)}
                        placeholder="Enter coupon code"
                        className="flex-1 bg-surface border border-line rounded-btn px-3 py-1.5 text-xs uppercase font-bold outline-none focus:border-brand text-ink"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-btn bg-ink text-white text-xs font-bold uppercase hover:bg-brand transition"
                      >
                        Apply
                      </button>
                    </div>
                    {voucherError && (
                      <p className="text-[11px] text-brand font-medium">{voucherError}</p>
                    )}
                    {appliedCoupon && voucherDiscount > 0 && (
                      <p className="text-[11px] text-success font-bold">
                        ✓ Coupon {appliedCoupon} applied!
                      </p>
                    )}
                  </form>
                )}
              </div>

              <div className="pt-3 border-t border-line flex items-baseline justify-between">
                <span className="text-base font-bold text-ink">Total</span>
                <span className="text-xl font-bold text-ink font-tabular">
                  {formatPrice(finalTotal)}
                </span>
              </div>

              <Link
                href="/checkout/address"
                className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark transition duration-150 active:scale-[0.98] shadow-md"
              >
                PROCEED TO CHECKOUT
                <ArrowRight size={15} strokeWidth={2.5} />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-surface border border-line rounded-card p-8 shadow-soft">
          <ShoppingBag size={48} className="mx-auto text-muted mb-3" />
          <h2 className="text-xl font-bold text-ink">Your cart is empty</h2>
          <p className="text-xs md:text-sm text-muted mt-1 max-w-sm mx-auto">
            Browse our authorized school catalog to add official shirts, trousers, and skirts.
          </p>
          <Link
            href="/shop"
            className="inline-block mt-6 px-6 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark transition shadow-soft"
          >
            Start Shopping
          </Link>
        </div>
      )}
    </div>
  );
}
