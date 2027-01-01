import {
  isMockMode,
  apiClient,
  getApiBaseUrl,
  createIdempotencyKey,
  createSuccessResponse,
  createErrorResponse,
} from "./apiClient";
import { orders } from "@/data/orders";

const STATUS_LABELS = {
  placed: "Placed",
  accepted: "Accepted",
  packed: "Packed",
  shipped: "Shipped",
  "out-for-delivery": "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

const STEP_SEQUENCE = [
  { key: "placed", label: "Placed" },
  { key: "accepted", label: "Accepted" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "out-for-delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
];

function formatDateDisplay(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
}

function formatDateTimeDisplay(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(iso);
  }
}

function buildTimeline(status, events = []) {
  const activeIdx = STEP_SEQUENCE.findIndex((s) => s.key === status);
  const byStatus = new Map();
  for (const ev of Array.isArray(events) ? events : []) {
    byStatus.set(ev.status, ev);
  }
  return STEP_SEQUENCE.map((step, idx) => {
    const ev = byStatus.get(step.key);
    const completed = activeIdx >= 0 && idx <= activeIdx;
    return {
      key: step.key,
      label: step.label,
      completed,
      isCurrent: step.key === status,
      date: ev?.createdAt ? formatDateDisplay(ev.createdAt) : "",
      time: ev?.createdAt
        ? new Date(ev.createdAt).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "",
      location: ev?.note || "",
    };
  });
}

/**
 * DTO Mapper: Transforms backend CustomerOrderDto to frontend UI schema
 */
export function mapOrderDTO(raw) {
  if (!raw) return null;
  const status = raw.status || "placed";
  const events = Array.isArray(raw.events) ? raw.events : [];
  const items = Array.isArray(raw.items)
    ? raw.items.map((item) => ({
        id: item.id,
        orderItemId: item.id,
        productId: item.productId || null,
        variantId: item.variantId || null,
        name: item.name || "",
        school: item.school || "Universal",
        size: String(item.size ?? ""),
        color: item.color || "Default",
        qty: Number(item.qty) || 1,
        price: Number(item.price) || 0,
        image: item.image || null,
        note: item.note || "",
      }))
    : [];

  const addr = raw.addressSnapshot || raw.shippingAddress || raw.address || null;
  const normalizedAddress = addr
    ? {
        fullName: addr.name || addr.fullName || "",
        mobile: addr.phone || addr.mobile || "",
        line1: addr.line || addr.line1 || "",
        landmark: addr.landmark || "",
        city: addr.city || "Bathinda",
        state: addr.state || "Punjab",
        pincode: addr.pincode || "",
      }
    : null;

  const subtotal = Number(raw.subtotal ?? raw.itemsSubtotal ?? raw.total ?? 0);
  const deliveryFee = Number(raw.deliveryFee ?? raw.deliveryCharge ?? 0);
  const discount = Number(raw.discount ?? 0);
  const total = Number(raw.total ?? subtotal - discount + deliveryFee);

  const timeline =
    Array.isArray(raw.timeline) && raw.timeline.length > 0
      ? raw.timeline
      : buildTimeline(status, events);

  const isClosed = status === "cancelled" || status === "rejected";
  const rawStepIdx = STEP_SEQUENCE.findIndex((s) => s.key === status);
  // OrderStepper uses 1-based step numbering (1 = Placed ... 6 = Delivered, 0 = Cancelled/Rejected)
  const currentStep = isClosed ? 0 : rawStepIdx >= 0 ? rawStepIdx + 1 : 1;

  return {
    id: String(raw.id || raw.order_id),
    number: raw.number || String(raw.id || ""),
    createdAt: raw.createdAt || raw.date || new Date().toISOString(),
    formattedDate: raw.formattedDate || formatDateDisplay(raw.createdAt || raw.date),
    status,
    statusLabel: raw.statusLabel || STATUS_LABELS[status] || status,
    total,
    itemsSubtotal: subtotal,
    discount,
    deliveryCharge: deliveryFee,
    couponCode: raw.couponCode || null,
    items,
    moreItems: Math.max(0, items.length - 1),
    events,
    timeline,
    tracking: raw.tracking
      ? {
          ...raw.tracking,
          current: isClosed
            ? 0
            : raw.tracking.current >= 1
              ? raw.tracking.current
              : currentStep,
        }
      : {
          current: currentStep,
          steps: STEP_SEQUENCE.map((s) => s.label),
          eta: raw.deliveryDateTime
            ? `Scheduled: ${formatDateTimeDisplay(raw.deliveryDateTime)}`
            : raw.eta || "",
          courier: raw.courier || "",
          number: raw.trackingNumber || "",
        },
    deliveryDateTime: raw.deliveryDateTime || null,
    deliveryDateFormatted: raw.deliveryDateTime
      ? formatDateTimeDisplay(raw.deliveryDateTime)
      : "",
    adminContactPhone: raw.adminContactPhone || null,
    cancelReason: raw.cancelReason || null,
    cancellationReason: raw.cancelReason || raw.cancellationReason || null,
    needsManualRefund: Boolean(raw.needsManualRefund),
    address: normalizedAddress,
    paymentMethod: String(raw.paymentMethod || "cod").toUpperCase(),
    paymentStatus: String(raw.paymentStatus || "pending"),
    payment:
      raw.payment && typeof raw.payment === "object"
        ? raw.payment
        : String(raw.paymentStatus || raw.payment || "pending").toUpperCase(),
  };
}

export const orderService = {
  async getOrders(params = {}) {
    if (isMockMode()) {
      let result = [...orders];
      if (params.status && params.status !== "all") {
        result = result.filter((o) => o.status === params.status);
      }
      return createSuccessResponse(result.map(mapOrderDTO), result.length);
    }

    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "all") {
        qs.set(k, String(v));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    const res = await apiClient.get(`orders${suffix}`);
    if (res.success && Array.isArray(res.data)) {
      return createSuccessResponse(res.data.map(mapOrderDTO), res.totalCount);
    }
    return res;
  },

  async getOrderById(id) {
    if (isMockMode()) {
      const found = orders.find((o) => String(o.id) === String(id));
      return createSuccessResponse(found ? mapOrderDTO(found) : null);
    }
    const res = await apiClient.get(`orders/${encodeURIComponent(String(id))}`);
    if (res.success && res.data) {
      return createSuccessResponse(mapOrderDTO(res.data));
    }
    return res;
  },

  async quoteCheckout({ items, couponCode, pincode }) {
    if (isMockMode()) {
      return createSuccessResponse({
        items,
        subtotal: 0,
        discount: 0,
        deliveryFee: 0,
        total: 0,
        serviceable: true,
      });
    }
    return apiClient.post("checkout/quote", {
      items,
      ...(couponCode ? { couponCode } : {}),
      ...(pincode ? { pincode } : {}),
    });
  },

  async createOrder({ items, addressId, couponCode, paymentMethod, idempotencyKey }) {
    if (isMockMode()) {
      const generatedId = `VU-${Math.floor(24620 + Math.random() * 900)}`;
      return createSuccessResponse(
        mapOrderDTO({
          id: generatedId,
          number: generatedId,
          status: "placed",
          items,
          paymentMethod,
        })
      );
    }
    const key = idempotencyKey || createIdempotencyKey("web-ord");
    const res = await apiClient.post(
      "orders",
      {
        items,
        addressId,
        paymentMethod,
        ...(couponCode ? { couponCode } : {}),
      },
      {
        headers: { "Idempotency-Key": key },
      }
    );
    if (res.success && res.data) {
      const mapped = mapOrderDTO(res.data);
      return createSuccessResponse({ ...mapped, gatewayPayment: res.data.payment || null });
    }
    return res;
  },

  async verifyPayment({ orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
    return apiClient.post("payments/verify", {
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });
  },

  async cancelOrder(orderId, reason) {
    return apiClient.post(`orders/${encodeURIComponent(String(orderId))}/cancel`, { reason });
  },

  async requestExchange(orderId, { orderItemId, requestedVariantId, qty, reason }) {
    return apiClient.post(`orders/${encodeURIComponent(String(orderId))}/exchange`, {
      orderItemId,
      requestedVariantId,
      qty,
      reason,
    });
  },

  async reorder(orderId) {
    return apiClient.post(`orders/${encodeURIComponent(String(orderId))}/reorder`, {});
  },

  async downloadInvoice(orderId, orderNumber) {
    if (typeof window === "undefined") return createErrorResponse("Browser only", 0);
    try {
      const res = await fetch(
        `${getApiBaseUrl()}/orders/${encodeURIComponent(String(orderId))}/invoice`,
        {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/pdf", "x-client-type": "web" },
        }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        return createErrorResponse(
          body.message || "Could not download invoice PDF.",
          res.status,
          body.code || `HTTP_${res.status}`
        );
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Vardhman-Invoice-${String(orderNumber || orderId).replace(/[^A-Za-z0-9_-]/g, "")}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      return createSuccessResponse(true);
    } catch (err) {
      return createErrorResponse(err?.message || "Could not download invoice PDF.", 0);
    }
  },
};
