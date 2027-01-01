"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle, ShieldCheck, Truck, CreditCard, AlertCircle } from "lucide-react";
import MockSignInCard from "@/components/auth/MockSignInCard";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { isMockMode, createIdempotencyKey } from "@/services/apiClient";
import { orderService } from "@/services/orderService";
import { addressService } from "@/services/addressService";
import { formatPrice } from "@/lib/format";

function loadRazorpayScript() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.getElementById("razorpay-checkout-sdk");
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.id = "razorpay-checkout-sdk";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export default function CheckoutPage() {
  const mock = isMockMode();
  const { isSignedIn, isHydrated, authUser } = useAuth();
  const { cart, subtotal, clearCart } = useCart();

  const [step, setStep] = useState("review"); // review | complete
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [orderInfo, setOrderInfo] = useState(null);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);

  const idempotencyKey = useMemo(() => createIdempotencyKey("web-ord"), []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      const saved = addressService.getSelectedAddressData();
      if (active && saved) setSelectedAddress(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (mock || !isSignedIn || cart.length === 0) return;
    const items = cart
      .filter((i) => i.variantId && /^[0-9a-f-]{36}$/i.test(i.variantId))
      .map((i) => ({ variantId: i.variantId, qty: i.qty }));
    if (items.length === 0) return;

    let active = true;
    orderService
      .quoteCheckout({ items, pincode: selectedAddress?.pincode || undefined })
      .then((res) => {
        if (active && res.success && res.data) {
          setQuote(res.data);
        }
      });
    return () => {
      active = false;
    };
  }, [mock, isSignedIn, cart, selectedAddress?.pincode]);

  const deliveryFee = quote ? Number(quote.deliveryFee || 0) : 0;
  const discount = quote ? Number(quote.discount || 0) : 0;
  const finalTotal = quote ? Number(quote.total || 0) : subtotal;

  const handlePlaceOrder = async () => {
    setError("");

    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    if (!mock && !selectedAddress?.id) {
      setError("Please select a delivery address first.");
      return;
    }

    const orderItems = mock
      ? cart
      : cart
          .filter((i) => i.variantId && /^[0-9a-f-]{36}$/i.test(i.variantId))
          .map((i) => ({ variantId: i.variantId, qty: i.qty }));

    if (!mock && orderItems.length === 0) {
      setError("Your cart contains items missing a valid variant ID. Remove and re-add them.");
      return;
    }

    setPlacing(true);
    const res = await orderService.createOrder({
      items: orderItems,
      addressId: selectedAddress?.id,
      paymentMethod,
      idempotencyKey,
    });

    if (!res.success || !res.data) {
      setPlacing(false);
      setError(res.error?.message || "Could not place your order. Please try again.");
      return;
    }

    const created = res.data;

    // Online payment flow (UPI / Card via Razorpay Checkout)
    if (!mock && paymentMethod !== "cod" && created.gatewayPayment?.gatewayOrderId) {
      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) {
        setPlacing(false);
        setError(
          `Order #${created.number} was created, but payment checkout failed to load. Open My Orders to retry or contact support.`
        );
        return;
      }

      const rzp = new window.Razorpay({
        key: created.gatewayPayment.keyId,
        amount: created.gatewayPayment.amount,
        currency: created.gatewayPayment.currency || "INR",
        name: "Vardhman School Uniforms",
        description: `Order #${created.number}`,
        order_id: created.gatewayPayment.gatewayOrderId,
        prefill: {
          name: authUser?.name || selectedAddress?.fullName || "",
          email: authUser?.email || "",
          contact: selectedAddress?.mobile || "",
        },
        handler: async (response) => {
          const verifyRes = await orderService.verifyPayment({
            orderId: created.id,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          setPlacing(false);
          if (!verifyRes.success) {
            setError(
              verifyRes.error?.message ||
                "Payment verification failed. Check My Orders before retrying."
            );
            return;
          }
          setOrderInfo(created);
          setStep("complete");
          clearCart();
        },
        modal: {
          ondismiss: () => {
            setPlacing(false);
            setError(
              `Payment cancelled for Order #${created.number}. You can check its status in My Orders.`
            );
          },
        },
      });
      rzp.open();
      return;
    }

    setPlacing(false);
    setOrderInfo(created);
    setStep("complete");
    clearCart();
  };

  if (!isHydrated) {
    return <div className="min-h-[50vh]" />;
  }

  if (!isSignedIn) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-4 py-12">
        <MockSignInCard
          title="Sign in to complete checkout"
          subtitle="Your cart stays saved while you sign in."
        />
      </div>
    );
  }

  if (step === "complete" && orderInfo) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-success-tint text-success mx-auto flex items-center justify-center border border-success/30">
          <CheckCircle size={32} />
        </div>
        <h1 className="text-2xl font-bold text-ink tracking-tight">
          Order Placed Successfully!
        </h1>
        <p className="text-sm text-muted">
          Your order <span className="font-bold text-ink">#{orderInfo.number || orderInfo.id}</span> has been placed. You will receive live updates as soon as our shop accepts it.
        </p>
        <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href={`/orders/${orderInfo.id}`}
            className="px-6 py-2.5 rounded-btn bg-brand text-white font-bold text-xs uppercase tracking-wider hover:bg-brand-dark transition shadow-soft"
          >
            Track Order Live
          </Link>
          <Link
            href="/shop"
            className="px-6 py-2.5 rounded-btn border border-line-strong bg-surface text-ink font-bold text-xs uppercase tracking-wider hover:bg-tile transition shadow-soft"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-250 px-4 md:px-6 lg:px-10 py-6 md:py-10 space-y-6">
      <div>
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-ink transition"
        >
          <ArrowLeft size={16} />
          Return to cart
        </Link>
      </div>

      <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
        Secure Checkout
      </h1>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-btn border border-brand-line bg-brand-tint px-4 py-3 text-xs font-semibold text-brand"
        >
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-surface border border-line rounded-card p-5 md:p-6 space-y-3 shadow-soft">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <h2 className="text-base font-bold text-ink flex items-center gap-2">
                <Truck size={18} className="text-brand" />
                Delivery Address
              </h2>
              <Link
                href="/checkout/address"
                className="text-xs font-bold text-brand hover:text-brand-dark hover:underline"
              >
                Change
              </Link>
            </div>
            {selectedAddress ? (
              <>
                <p className="text-sm font-bold text-ink">{selectedAddress.fullName}</p>
                <p className="text-xs text-muted leading-relaxed">
                  {selectedAddress.line ||
                    `${selectedAddress.houseNo}, ${selectedAddress.streetArea}${
                      selectedAddress.landmark ? `, ${selectedAddress.landmark}` : ""
                    }`}
                  , {selectedAddress.city}, {selectedAddress.state} {selectedAddress.pincode}
                </p>
                <p className="text-xs text-muted font-tabular">
                  Phone: {selectedAddress.mobile}
                </p>
              </>
            ) : (
              <p className="text-xs text-muted">
                No address selected yet.{" "}
                <Link href="/checkout/address" className="font-bold text-brand hover:underline">
                  Choose a Bathinda address
                </Link>
              </p>
            )}
          </div>

          <div className="bg-surface border border-line rounded-card p-5 md:p-6 space-y-4 shadow-soft">
            <h2 className="text-base font-bold text-ink flex items-center gap-2 border-b border-line pb-2.5">
              <CreditCard size={18} className="text-brand" />
              Select Payment Method
            </h2>

            <div className="space-y-2.5">
              {[
                { id: "cod", label: "Cash on Delivery (Doorstep Fit & Pay)", note: "Pay after delivery" },
                { id: "upi", label: "UPI (Google Pay, PhonePe, Paytm)", note: "Via Razorpay" },
                { id: "card", label: "Credit / Debit Card", note: "Visa, Mastercard, RuPay via Razorpay" },
              ].map((m) => (
                <label
                  key={m.id}
                  htmlFor={`payment-${m.id}`}
                  className={`flex items-start gap-3 p-3 rounded-[10px] border cursor-pointer transition ${
                    paymentMethod === m.id
                      ? "border-brand bg-brand-tint"
                      : "border-line bg-surface hover:bg-tile"
                  }`}
                >
                  <input
                    type="radio"
                    id={`payment-${m.id}`}
                    name="payment"
                    value={m.id}
                    checked={paymentMethod === m.id}
                    onChange={() => setPaymentMethod(m.id)}
                    className="mt-1 accent-brand"
                  />
                  <div>
                    <span className="text-xs font-bold text-ink">{m.label}</span>
                    <p className="text-[11px] text-muted">{m.note}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-surface border border-line rounded-card p-5 md:p-6 space-y-4 shadow-soft">
            <h3 className="text-base font-bold text-ink border-b border-line pb-3">
              Order Summary
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-muted">
                <span>Items Subtotal</span>
                <span className="text-ink font-semibold font-tabular">
                  {formatPrice(subtotal)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-success font-medium">
                  <span>Discount</span>
                  <span className="font-tabular">-{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>Shipping</span>
                <span className="text-success font-bold uppercase font-tabular">
                  {deliveryFee > 0 ? formatPrice(deliveryFee) : "FREE"}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-baseline justify-between">
              <span className="text-base font-bold text-ink">Total to Pay</span>
              <span className="text-xl font-bold text-ink font-tabular">
                {formatPrice(finalTotal)}
              </span>
            </div>

            <button
              type="button"
              disabled={placing}
              onClick={handlePlaceOrder}
              className="w-full py-3 px-6 rounded-btn bg-brand text-white font-bold text-xs uppercase tracking-wider hover:bg-brand-dark transition duration-150 active:scale-[0.98] shadow-soft disabled:opacity-60"
            >
              {placing ? "PLACING ORDER..." : `PLACE ORDER · ${formatPrice(finalTotal)}`}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted pt-2">
              <ShieldCheck size={14} className="text-brand" />
              <span>100% Encrypted & Authentic Guarantee</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
