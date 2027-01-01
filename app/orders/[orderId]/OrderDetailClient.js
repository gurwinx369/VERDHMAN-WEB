"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  Truck,
  MapPin,
  CreditCard,
  Phone,
  Mail,
  Package,
  Ban,
  AlertCircle,
  RotateCcw,
  Download,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import MockSignInCard from "@/components/auth/MockSignInCard";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { isMockMode, getApiBaseUrl } from "@/services/apiClient";
import { orderService, mapOrderDTO } from "@/services/orderService";
import { shopConfig } from "@/lib/shopConfig";
import {
  startOrderTrackSweep,
  attachSweepVisibility,
  VERTICAL_BEAM_STYLE,
} from "@/lib/orderSweep";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

function getStatusVariant(status) {
  if (status === "delivered") return "success";
  if (status === "cancelled" || status === "rejected") return "neutral";
  if (status === "out-for-delivery") return "danger";
  return "warning";
}

function renderStatusIcon(status) {
  if (status === "delivered") return <CheckCircle2 size={13} strokeWidth={2.2} aria-hidden="true" />;
  if (status === "cancelled" || status === "rejected") return <Ban size={13} strokeWidth={2.2} aria-hidden="true" />;
  if (status === "out-for-delivery" || status === "shipped") return <Truck size={13} strokeWidth={2.2} aria-hidden="true" />;
  return <Clock size={13} strokeWidth={2.2} aria-hidden="true" />;
}

export default function OrderDetailClient({ orderId }) {
  const router = useRouter();
  const mock = isMockMode();
  const { isSignedIn, isHydrated } = useAuth();
  const { reloadCart } = useCart();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMsg, setActionMsg] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [busy, setBusy] = useState(false);

  const verticalTrackRef = useRef(null);
  const verticalBeamRefs = useRef([]);

  const fetchOrder = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError("");
    const res = await orderService.getOrderById(orderId);
    if (res.success && res.data) {
      setOrder(res.data);
    } else {
      setError(res.error?.message || "Order not found.");
    }
    setLoading(false);
  }, [orderId]);

  useEffect(() => {
    if (!isHydrated || !isSignedIn || !orderId) return;
    let active = true;
    orderService.getOrderById(orderId).then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setOrder(res.data);
      } else {
        setError(res.error?.message || "Order not found.");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isHydrated, isSignedIn, orderId]);

  // Live SSE updates (Admin Accept / Reject / Packed / Shipped reflects live!)
  useEffect(() => {
    if (mock || !isHydrated || !isSignedIn || !orderId || typeof EventSource === "undefined") {
      return;
    }
    const streamUrl = `${getApiBaseUrl()}/orders/${encodeURIComponent(orderId)}/stream`;
    const es = new EventSource(streamUrl, { withCredentials: true });

    const onUpdate = (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed?.order) {
          setOrder(mapOrderDTO(parsed.order));
        } else {
          fetchOrder();
        }
      } catch {
        fetchOrder();
      }
    };

    es.addEventListener("order_updated", onUpdate);
    es.onerror = () => {
      // Browser EventSource retries automatically
    };

    return () => {
      es.removeEventListener("order_updated", onUpdate);
      es.close();
    };
  }, [mock, isHydrated, isSignedIn, orderId, fetchOrder]);

  const isCancelledOrRejected = Boolean(
    order && (order.status === "cancelled" || order.status === "rejected")
  );
  const completedVerticalSegments =
    order && !isCancelledOrRejected
      ? order.timeline.reduce((count, step, idx) => {
          const isLast = idx === order.timeline.length - 1;
          if (!isLast && step.completed && order.timeline[idx + 1]?.completed) {
            return count + 1;
          }
          return count;
        }, 0)
      : 0;

  useEffect(() => {
    if (!isHydrated || !isSignedIn || completedVerticalSegments <= 0) return;
    const elements = verticalBeamRefs.current.slice(0, completedVerticalSegments).filter(Boolean);
    const animations = startOrderTrackSweep(elements, { direction: "vertical" });
    const detachVisibility = attachSweepVisibility(animations, verticalTrackRef.current);
    return () => {
      detachVisibility();
      animations.forEach((anim) => anim.cancel());
    };
  }, [isHydrated, isSignedIn, completedVerticalSegments, orderId]);

  const handleCancel = async (e) => {
    e.preventDefault();
    if (cancelReason.trim().length < 3) {
      setActionMsg("Please enter a short cancellation reason.");
      return;
    }
    setBusy(true);
    setActionMsg("");
    const res = await orderService.cancelOrder(order.id, cancelReason.trim());
    setBusy(false);
    if (!res.success) {
      setActionMsg(res.error?.message || "Could not cancel order.");
      return;
    }
    setCancelOpen(false);
    setCancelReason("");
    setActionMsg("Order cancelled.");
    await fetchOrder();
  };

  const handleReorder = async () => {
    setBusy(true);
    const res = await orderService.reorder(order.id);
    setBusy(false);
    if (res.success) {
      await reloadCart();
      router.push("/cart");
    } else {
      setActionMsg(res.error?.message || "Could not reorder items.");
    }
  };

  const handleDownloadInvoice = async () => {
    setBusy(true);
    const res = await orderService.downloadInvoice(order.id, order.number);
    setBusy(false);
    if (!res.success) {
      setActionMsg(res.error?.message || "Invoice download failed.");
    }
  };

  if (!isHydrated) {
    return <div className="mx-auto w-full max-w-[1000px] px-4 py-10 min-h-[50vh]" />;
  }

  if (!isSignedIn) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-10 md:py-16">
        <MockSignInCard
          title="Sign in to view your orders"
          subtitle="Track your uniform orders, delivery status, and receipts."
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1000px] px-4 md:px-6 py-10 space-y-4">
        <div className="h-24 bg-tile rounded-card animate-pulse" />
        <div className="h-64 bg-tile rounded-card animate-pulse" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-4 md:px-6 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-tile border border-line text-muted mx-auto flex items-center justify-center">
          <Package size={28} strokeWidth={1.6} aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-ink tracking-tight">Order not found</h1>
        <p className="text-sm text-muted max-w-sm mx-auto">{error || `Could not find order ${orderId}.`}</p>
        <div className="pt-2">
          <Link
            href="/orders"
            className="motion-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark shadow-soft"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  const canCancel = ["placed", "accepted", "packed"].includes(order.status);

  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 md:px-6 py-6 md:py-10 space-y-6 bg-paper text-ink">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/orders"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-ink transition"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Orders
        </Link>

        <div className="flex items-center gap-2">
          {!mock && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDownloadInvoice}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn border border-line bg-surface hover:bg-tile text-xs font-bold text-ink disabled:opacity-60"
            >
              <Download size={13} />
              Invoice PDF
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={handleReorder}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn border border-ink bg-surface hover:bg-tile text-xs font-bold text-ink disabled:opacity-60"
          >
            <RotateCcw size={13} />
            Reorder
          </button>
          {canCancel && !mock && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setCancelOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn border border-brand-line bg-brand-tint text-xs font-bold text-brand disabled:opacity-60"
            >
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {actionMsg && (
        <div className="rounded-btn border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink">
          {actionMsg}
        </div>
      )}

      {cancelOpen && (
        <form
          onSubmit={handleCancel}
          className="bg-surface border border-brand-line rounded-card p-4 space-y-3"
        >
          <p className="text-xs font-bold text-ink">Reason for cancellation</p>
          <input
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g. Ordered wrong size"
            className="w-full rounded-btn border border-line px-3 py-2 text-xs text-ink outline-none focus:border-brand"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-btn bg-brand text-white text-xs font-bold uppercase"
            >
              Confirm Cancel
            </button>
            <button
              type="button"
              onClick={() => setCancelOpen(false)}
              className="px-4 py-2 rounded-btn border border-line text-xs font-bold text-ink"
            >
              Keep Order
            </button>
          </div>
        </form>
      )}

      <section className="bg-surface border border-line rounded-card p-5 sm:p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-ink font-tabular tracking-tight">
            Order #{order.number}
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Placed on {order.formattedDate}
          </p>
        </div>

        <Badge variant={getStatusVariant(order.status)} size="md" className="self-start sm:self-center">
          {renderStatusIcon(order.status)}
          {order.statusLabel}
        </Badge>
      </section>

      <section
        id="tracking"
        className="scroll-mt-24 bg-surface border border-line rounded-card p-5 sm:p-6 shadow-soft space-y-4"
        aria-labelledby="order-tracking-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <h2 id="order-tracking-heading" className="text-base font-bold text-ink flex items-center gap-2">
            {isCancelledOrRejected ? (
              <AlertCircle size={18} className="text-brand" aria-hidden="true" />
            ) : (
              <Truck size={18} className="text-brand" aria-hidden="true" />
            )}
            {isCancelledOrRejected ? "Cancellation & Refund" : "Order Tracking"}
          </h2>

          {!isCancelledOrRejected && order.deliveryDateFormatted && (
            <span className="text-xs font-semibold text-brand">
              Scheduled Delivery: {order.deliveryDateFormatted}
            </span>
          )}
        </div>

        {isCancelledOrRejected ? (
          <div className="space-y-3 text-sm text-body">
            <div className="bg-tile border border-line rounded-btn p-4 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Reason</p>
              <p className="font-semibold text-ink">
                {order.cancellationReason || "Order was cancelled."}
              </p>
            </div>
            <div className="bg-brand-tint/40 border border-brand-line rounded-btn p-4 flex items-start gap-2.5">
              <RotateCcw size={16} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-xs font-bold uppercase tracking-wider text-brand">Refund Note</p>
                <p className="text-xs sm:text-sm text-ink">
                  {order.needsManualRefund
                    ? "Our team is reviewing your refund manually and will update you shortly."
                    : "If paid online, any eligible refund is processed back to your original payment method."}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <ol ref={verticalTrackRef} className="space-y-0" aria-label="Order tracking timeline">
            {order.timeline.map((step, idx) => {
              const isLast = idx === order.timeline.length - 1;
              return (
                <li key={step.key} className="flex gap-3.5 sm:gap-4">
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center border-2 mt-0.5",
                        step.completed
                          ? step.isCurrent
                            ? "bg-surface border-brand text-brand ring-4 ring-brand-tint"
                            : "bg-brand border-brand text-white"
                          : "bg-surface border-line-strong text-muted"
                      )}
                    >
                      {step.completed ? (
                        step.isCurrent ? (
                          <span className="w-2 h-2 rounded-full bg-brand" />
                        ) : (
                          <CheckCircle2 size={13} strokeWidth={2.5} aria-hidden="true" />
                        )
                      ) : (
                        <Circle size={10} aria-hidden="true" />
                      )}
                    </div>
                    {!isLast && (
                      <div
                        className={cn(
                          "relative w-[4px] flex-1 min-h-[28px] overflow-hidden",
                          step.completed && order.timeline[idx + 1]?.completed ? "bg-brand" : "bg-line"
                        )}
                        aria-hidden="true"
                      >
                        {step.completed && order.timeline[idx + 1]?.completed && (
                          <span
                            ref={(el) => {
                              verticalBeamRefs.current[idx] = el;
                            }}
                            style={VERTICAL_BEAM_STYLE}
                            className="vsu-stepper-segment-beam-vertical"
                          />
                        )}
                      </div>
                    )}
                  </div>

                  <div className={cn("pb-5 min-w-0", isLast && "pb-1")}>
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={cn(
                          "text-sm font-bold",
                          step.isCurrent ? "text-brand" : step.completed ? "text-ink" : "text-muted"
                        )}
                      >
                        {step.label}
                      </p>
                      {step.isCurrent && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-pill bg-brand-tint text-brand border border-brand-line">
                          Current
                        </span>
                      )}
                    </div>
                    {step.completed ? (
                      <div className="mt-0.5 space-y-0.5 text-xs text-muted">
                        {step.date && (
                          <p className="font-tabular">
                            {step.date}
                            {step.time ? ` · ${step.time}` : ""}
                          </p>
                        )}
                        {step.location && <p>{step.location}</p>}
                      </div>
                    ) : (
                      <p className="mt-0.5 text-xs text-muted">Pending</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="lg:col-span-2 bg-surface border border-line rounded-card p-5 sm:p-6 shadow-soft space-y-4">
          <h2 className="text-base font-bold text-ink border-b border-line pb-3">
            Items in this order ({order.items.reduce((s, i) => s + i.qty, 0)})
          </h2>

          <ul className="divide-y divide-line">
            {order.items.map((item, idx) => (
              <li key={`${item.productId || item.name}-${idx}`} className="py-4 first:pt-1 last:pb-1 flex items-start gap-3.5 sm:gap-4">
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 bg-tile border border-line rounded-btn overflow-hidden shrink-0 flex items-center justify-center">
                  {item.image ? (
                    <Image src={item.image} alt={item.name} fill className="object-cover p-1" sizes="80px" />
                  ) : (
                    <Package size={20} className="text-muted" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <h3 className="text-sm font-bold text-ink leading-snug">{item.name}</h3>
                  <p className="text-xs text-muted">{item.school || "Official Uniform"}</p>
                  <p className="text-xs text-body font-tabular">
                    Size {item.size} · Qty {item.qty}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-ink font-tabular">
                    {formatPrice(item.price * item.qty)}
                  </p>
                  {item.qty > 1 && (
                    <p className="text-[11px] text-muted font-tabular">
                      {formatPrice(item.price)} each
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-4">
          <section className="bg-surface border border-line rounded-card p-5 shadow-soft space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted border-b border-line pb-2.5">
              Price Details
            </h2>
            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between text-muted">
                <span>Items Subtotal</span>
                <span className="text-ink font-medium font-tabular">{formatPrice(order.itemsSubtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-success font-medium">
                  <span>Discount</span>
                  <span className="font-tabular">-{formatPrice(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>Delivery</span>
                <span className="text-success font-bold font-tabular">
                  {order.deliveryCharge > 0 ? formatPrice(order.deliveryCharge) : "FREE"}
                </span>
              </div>
            </div>
            <div className="pt-3 border-t border-line flex items-baseline justify-between">
              <span className="text-sm font-bold text-ink">Total</span>
              <span className="text-lg font-bold text-ink font-tabular">{formatPrice(order.total)}</span>
            </div>
          </section>

          {order.address && (
            <section className="bg-surface border border-line rounded-card p-5 shadow-soft space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <MapPin size={14} className="text-brand" aria-hidden="true" />
                Delivery Address
              </h2>
              <p className="text-sm font-bold text-ink">{order.address.fullName}</p>
              <p className="text-xs text-body leading-relaxed">
                {order.address.line1}
                <br />
                {order.address.city}, {order.address.state} – {order.address.pincode}
              </p>
              <p className="text-xs text-muted font-tabular">Phone: {order.address.mobile}</p>
            </section>
          )}

          <section className="bg-surface border border-line rounded-card p-5 shadow-soft space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <CreditCard size={14} className="text-brand" aria-hidden="true" />
              Payment
            </h2>
            <p className="text-sm font-bold text-ink">{order.paymentMethod}</p>
            <p className="text-xs font-semibold text-success uppercase">{order.paymentStatus}</p>
          </section>

          <section className="bg-surface border border-line rounded-card p-5 shadow-soft space-y-2.5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
              Need help with this order?
            </h2>
            <a
              href={`tel:${(order.adminContactPhone || shopConfig.phone).replace(/\s+/g, "")}`}
              className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink hover:text-brand font-tabular"
            >
              <Phone size={14} className="text-brand shrink-0" aria-hidden="true" />
              {order.adminContactPhone || shopConfig.phone}
            </a>
            <a
              href={`mailto:${shopConfig.email}`}
              className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink hover:text-brand"
            >
              <Mail size={14} className="text-brand shrink-0" aria-hidden="true" />
              {shopConfig.email}
            </a>
            <p className="text-[11px] text-muted">{shopConfig.hours}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
