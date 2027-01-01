"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle, Package, Truck, RotateCcw } from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import Badge from "@/components/ui/Badge";
import OrderStepper from "@/components/ui/OrderStepper";
import MockSignInCard from "@/components/auth/MockSignInCard";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { orderService } from "@/services/orderService";
import { formatPrice } from "@/lib/format";

const ONGOING_STATUSES = new Set([
  "placed",
  "accepted",
  "packed",
  "shipped",
  "out-for-delivery",
]);

const CLOSED_STATUSES = new Set(["cancelled", "rejected"]);

export default function OrdersPage() {
  const router = useRouter();
  const { isSignedIn, isHydrated } = useAuth();
  const { reloadCart } = useCart();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("ongoing");
  const [reorderingId, setReorderingId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await orderService.getOrders({ limit: 50 });
    if (res.success && Array.isArray(res.data)) {
      setOrders(res.data);
    } else {
      setError(res.error?.message || "Could not load orders.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isHydrated || !isSignedIn) return;
    let active = true;
    orderService.getOrders({ limit: 50 }).then((res) => {
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        setOrders(res.data);
      } else {
        setError(res.error?.message || "Could not load orders.");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isHydrated, isSignedIn]);

  const dynamicOrderTabs = useMemo(() => {
    const ongoingCount = orders.filter((o) => ONGOING_STATUSES.has(o.status)).length;
    const deliveredCount = orders.filter((o) => o.status === "delivered").length;
    const closedCount = orders.filter((o) => CLOSED_STATUSES.has(o.status)).length;

    return [
      { id: "ongoing", label: `ONGOING (${ongoingCount})` },
      { id: "delivered", label: `DELIVERED (${deliveredCount})` },
      { id: "cancelled", label: `CANCELLED / REJECTED (${closedCount})` },
    ];
  }, [orders]);

  const activeOrdersCount = useMemo(
    () => orders.filter((o) => ONGOING_STATUSES.has(o.status)).length,
    [orders]
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (activeTab === "ongoing") return ONGOING_STATUSES.has(order.status);
      if (activeTab === "delivered") return order.status === "delivered";
      if (activeTab === "cancelled") return CLOSED_STATUSES.has(order.status);
      return true;
    });
  }, [orders, activeTab]);

  const handleReorder = async (orderId) => {
    setReorderingId(orderId);
    const res = await orderService.reorder(orderId);
    setReorderingId(null);
    if (res.success) {
      await reloadCart();
      router.push("/cart");
    } else {
      alert(res.error?.message || "Could not reorder items.");
    }
  };

  if (!isHydrated) {
    return <div className="mx-auto w-full max-w-[1280px] px-4 py-10 min-h-[50vh]" />;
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

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-6 md:py-10 space-y-6 bg-paper text-ink">
      <div className="space-y-1.5">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
            My Orders
          </h1>
          <span className="px-2.5 py-0.5 rounded-pill bg-brand-tint text-brand border border-brand-line text-xs font-bold uppercase tracking-wide font-tabular">
            {activeOrdersCount} ACTIVE ORDERS
          </span>
        </div>
        <p className="text-xs md:text-sm text-muted">
          Track standard uniforms, scheduled deliveries, and exchange eligibility.
        </p>
      </div>

      <div>
        <Tabs
          tabs={dynamicOrderTabs}
          activeTab={activeTab}
          onChange={setActiveTab}
          layoutId="order-tab"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="bg-surface border border-line rounded-card h-56 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-surface border border-brand-line rounded-card p-8 text-center space-y-3">
          <p className="text-sm font-bold text-ink">Could not load orders</p>
          <p className="text-xs text-muted">{error}</p>
          <button
            type="button"
            onClick={loadOrders}
            className="px-5 py-2 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider"
          >
            Retry
          </button>
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 items-stretch"
          >
            {filteredOrders.length > 0 ? (
              filteredOrders.map((order) => {
                const isDelivered = order.status === "delivered";
                const isClosed = CLOSED_STATUSES.has(order.status);
                const firstItem = order.items[0];

                return (
                  <div
                    key={order.id}
                    className="bg-surface border border-line rounded-card p-4 md:p-6 flex flex-col justify-between gap-5 shadow-soft hover:shadow-card hover:border-line-strong transition duration-200 h-full"
                  >
                    <div>
                      <div className="flex items-center justify-between pb-3 border-b border-line">
                        <div>
                          <span className="text-sm md:text-base font-bold text-ink font-tabular">
                            Order #{order.number}
                          </span>
                          <p className="text-[11px] text-muted">
                            Placed on {order.formattedDate}
                          </p>
                        </div>

                        <Badge
                          variant={
                            isDelivered
                              ? "success"
                              : isClosed
                                ? "neutral"
                                : order.status === "out-for-delivery"
                                  ? "danger"
                                  : "warning"
                          }
                          size="sm"
                        >
                          {order.statusLabel}
                        </Badge>
                      </div>

                      {firstItem && (
                        <div className="mt-4 flex items-center gap-3">
                          <div className="relative w-16 h-16 bg-tile rounded-btn overflow-hidden shrink-0 border border-line flex items-center justify-center">
                            {firstItem.image ? (
                              <Image
                                src={firstItem.image}
                                alt={firstItem.name}
                                fill
                                className="object-cover p-1"
                                sizes="64px"
                              />
                            ) : (
                              <Package size={20} className="text-muted" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-xs md:text-sm text-ink truncate">
                              {firstItem.name}
                            </h3>
                            <p className="text-[11px] text-muted">
                              {firstItem.school || "Official Uniform"} · Size {firstItem.size}
                            </p>
                            <div className="flex items-baseline gap-2 mt-1">
                              <span className="text-sm font-bold text-ink font-tabular">
                                {formatPrice(order.total)}
                              </span>
                              {order.moreItems > 0 && (
                                <span className="text-[11px] text-muted">
                                  +{order.moreItems} more item{order.moreItems > 1 ? "s" : ""}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {!isDelivered && !isClosed && order.tracking && (
                        <div className="mt-5 pt-3 border-t border-line">
                          <OrderStepper
                            current={order.tracking.current}
                            steps={order.tracking.steps}
                            status={order.status}
                            cancelled={isClosed}
                          />
                        </div>
                      )}

                      <div className="mt-4 flex items-center justify-between text-xs text-muted">
                        <span className="font-medium text-ink flex items-center gap-1.5 truncate">
                          <Truck size={14} className="text-brand shrink-0" />
                          {order.deliveryDateFormatted
                            ? `Scheduled: ${order.deliveryDateFormatted}`
                            : order.tracking?.eta || "Pending confirmation"}
                        </span>
                        <span className="flex items-center gap-1 text-success font-semibold shrink-0 ml-2">
                          <CheckCircle size={13} />
                          {order.paymentMethod}
                        </span>
                      </div>

                      {isClosed && order.cancelReason && (
                        <div className="mt-3 p-2 rounded-btn bg-tile text-[11px] text-muted border border-line">
                          Reason: {order.cancelReason}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 flex items-center gap-3 mt-auto">
                      {isDelivered ? (
                        <>
                          <button
                            type="button"
                            disabled={reorderingId === order.id}
                            onClick={() => handleReorder(order.id)}
                            className="motion-btn flex-1 py-2.5 px-4 rounded-btn bg-brand text-white font-bold text-xs uppercase tracking-wider hover:bg-brand-dark disabled:opacity-60"
                          >
                            {reorderingId === order.id ? "ADDING..." : "REORDER"}
                          </button>
                          <Link
                            href={`/orders/${order.id}`}
                            className="motion-btn flex-1 py-2.5 px-4 rounded-btn border border-ink text-ink font-bold text-xs uppercase tracking-wider bg-surface hover:bg-tile text-center inline-flex items-center justify-center gap-1"
                          >
                            <RotateCcw size={13} />
                            DETAILS / EXCHANGE
                          </Link>
                        </>
                      ) : isClosed ? (
                        <Link
                          href={`/orders/${order.id}`}
                          className="motion-btn w-full py-2.5 px-4 rounded-btn border border-ink text-ink font-bold text-xs uppercase tracking-wider bg-surface hover:bg-tile text-center"
                        >
                          VIEW DETAILS
                        </Link>
                      ) : (
                        <>
                          <Link
                            href={`/orders/${order.id}#tracking`}
                            className="motion-btn flex-1 py-2.5 px-4 rounded-btn bg-brand text-white font-bold text-xs uppercase tracking-wider hover:bg-brand-dark text-center"
                          >
                            TRACK LIVE
                          </Link>
                          <Link
                            href={`/orders/${order.id}`}
                            className="motion-btn flex-1 py-2.5 px-4 rounded-btn border border-ink text-ink font-bold text-xs uppercase tracking-wider bg-surface hover:bg-tile text-center"
                          >
                            VIEW DETAILS
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full py-16 text-center bg-surface border border-line rounded-card p-8 shadow-soft">
                <Package size={36} className="mx-auto text-muted mb-2" />
                <h2 className="text-lg font-bold text-ink">No orders here</h2>
                <p className="text-xs text-muted mt-1">
                  There are no orders matching this status tab.
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
