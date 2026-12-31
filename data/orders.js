/**
 * Orders Dataset for Vardhman School Uniforms
 * Rigorous data integrity: total strictly equals sum of line items
 * Catalog prices matched accurately (e.g. Wool-Blend Winter Blazer = ₹1,650)
 */

const DEFAULT_DELIVERY_ADDRESS = {
  fullName: "Rohan Sharma",
  mobile: "+91 00000 00000", // DUMMY - replace before launch
  line1: "H.No. 42, First Floor, Model Town Phase 2",
  landmark: "Near Rose Garden",
  city: "Bathinda",
  state: "Punjab",
  pincode: "151001",
};

const BASE_TIMELINE_STEPS = [
  { key: "placed", label: "Placed" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "out-for-delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
];

const STATUS_TO_TIMELINE_INDEX = {
  placed: 0,
  packed: 1,
  shipped: 2,
  "out-for-delivery": 3,
  delivered: 4,
};

function buildOrderTimeline(order) {
  const activeIdx = STATUS_TO_TIMELINE_INDEX[order.status];
  if (activeIdx === undefined) return [];
  const overrides = order.timelineDetails || {};

  return BASE_TIMELINE_STEPS.map((step, idx) => {
    const completed = idx <= activeIdx;
    const isCurrent = idx === activeIdx;
    const detail = overrides[step.key] || null;
    return {
      ...step,
      completed,
      isCurrent,
      date: completed ? detail?.date || order.formattedDate : null,
      time: completed ? detail?.time || null : null,
      location: completed ? detail?.location || null : null,
    };
  });
}

export const orders = [
  // --- ONGOING ORDERS (4 orders spanning tracker steps) ---
  {
    id: "VU-24617",
    status: "out-for-delivery",
    statusLabel: "Out for delivery",
    date: "2026-11-14",
    formattedDate: "14 Nov 2026",
    total: 1330,
    items: [
      {
        productId: "prod-001",
        name: "Full-Sleeve Oxford Cotton Shirt",
        image: "/images/products/oxford-shirt.jpg",
        price: 430,
        qty: 2,
        size: "30",
        school: "Greenfield Public",
      },
      {
        productId: "prod-005",
        name: "Pleated Heavy Trousers",
        image: "/images/products/pleated-trousers.jpg",
        price: 470,
        qty: 1,
        size: "30",
        school: "Greenfield Public",
      },
    ],
    moreItems: 1,
    tracking: {
      current: 3,
      steps: ["Placed", "Packed", "Shipped", "Delivered"],
      eta: "Arriving Mon, 16 Nov",
    },
    payment: "Payment Cleared",
    paymentMethod: "UPI",
    deliveryCharge: 0,
    address: DEFAULT_DELIVERY_ADDRESS,
    timelineDetails: {
      placed: { date: "14 Nov 2026", time: "10:15 AM", location: "Online Order · Bathinda" },
      packed: { date: "14 Nov 2026", time: "03:40 PM", location: "Vardhman Store, Main Road, Nai Basti" },
      shipped: { date: "15 Nov 2026", time: "09:20 AM", location: "Bathinda Dispatch Hub" },
      "out-for-delivery": { date: "16 Nov 2026", time: "08:55 AM", location: "Local Delivery Partner · Model Town" },
    },
  },
  {
    id: "VU-24602",
    status: "packed",
    statusLabel: "Packed",
    date: "2026-11-12",
    formattedDate: "12 Nov 2026",
    total: 1650,
    items: [
      {
        productId: "prod-011",
        name: "Wool-Blend Winter Blazer",
        image: "/images/products/winter-blazer.jpg",
        price: 1650,
        qty: 1,
        size: "32",
        school: "DAV Public School",
        customTailored: true,
        note: "Custom Tailored • Size 32",
      },
    ],
    moreItems: 0,
    tracking: {
      current: 2,
      steps: ["Placed", "Packed", "Shipped", "Delivered"],
      eta: "Shipping by Thu, 19 Nov",
    },
    payment: "Payment Cleared",
    paymentMethod: "Card",
    deliveryCharge: 0,
    address: DEFAULT_DELIVERY_ADDRESS,
    timelineDetails: {
      placed: { date: "12 Nov 2026", time: "11:05 AM", location: "Online Order · Bathinda" },
      packed: { date: "13 Nov 2026", time: "06:45 PM", location: "Vardhman Store, Main Road, Nai Basti" },
    },
  },
  {
    id: "VU-24580",
    status: "shipped",
    statusLabel: "Shipped",
    date: "2026-11-10",
    formattedDate: "10 Nov 2026",
    total: 700,
    items: [
      {
        productId: "prod-008",
        name: "Box-Pleat Divided Skirt",
        image: "/images/products/divided-skirt.jpg",
        price: 520,
        qty: 1,
        size: "28",
        school: "Sacred Heart Senior Secondary",
      },
      {
        productId: "prod-015",
        name: "Regulation Lycra Socks",
        image: "/images/products/lycra-socks.jpg",
        price: 180,
        qty: 1,
        size: "M",
        school: "Universal Standard",
      },
    ],
    moreItems: 0,
    tracking: {
      current: 3,
      steps: ["Placed", "Packed", "Shipped", "Delivered"],
      eta: "In Transit • Arriving Fri, 20 Nov",
    },
    payment: "Payment Cleared",
    paymentMethod: "Net banking",
    deliveryCharge: 0,
    address: DEFAULT_DELIVERY_ADDRESS,
    timelineDetails: {
      placed: { date: "10 Nov 2026", time: "09:30 AM", location: "Online Order · Bathinda" },
      packed: { date: "10 Nov 2026", time: "04:15 PM", location: "Vardhman Store, Main Road, Nai Basti" },
      shipped: { date: "11 Nov 2026", time: "02:15 PM", location: "Bathinda Dispatch Hub" },
    },
  },
  {
    id: "VU-24550",
    status: "placed",
    statusLabel: "Placed",
    date: "2026-11-09",
    formattedDate: "9 Nov 2026",
    total: 1000,
    items: [
      {
        productId: "prod-003",
        name: "House-Colour Polo T-Shirt",
        image: "/images/products/polo-tshirt.jpg",
        price: 340,
        qty: 2,
        size: "30",
        school: "Universal Standard",
      },
      {
        productId: "prod-007",
        name: "Primary Shorts",
        image: "/images/products/primary-shorts.jpg",
        price: 320,
        qty: 1,
        size: "24",
        school: "Greenfield Public",
      },
    ],
    moreItems: 1,
    tracking: {
      current: 1,
      steps: ["Placed", "Packed", "Shipped", "Delivered"],
      eta: "Processing at Central Warehouse",
    },
    payment: "Payment Cleared",
    paymentMethod: "Cash on delivery",
    deliveryCharge: 0,
    address: DEFAULT_DELIVERY_ADDRESS,
    timelineDetails: {
      placed: { date: "9 Nov 2026", time: "12:10 PM", location: "Online Order · Bathinda" },
    },
  },

  // --- DELIVERED ORDERS (3 orders) ---
  {
    id: "VU-24211",
    status: "delivered",
    statusLabel: "Delivered",
    date: "2026-11-05",
    formattedDate: "5 Nov 2026",
    total: 520,
    items: [
      {
        productId: "prod-008",
        name: "Box-Pleat Divided Skirt",
        image: "/images/products/divided-skirt.jpg",
        price: 520,
        qty: 1,
        size: "28",
        school: "St. Mary's Convent",
      },
    ],
    moreItems: 0,
    tracking: {
      current: 4,
      steps: ["Placed", "Packed", "Shipped", "Delivered"],
      eta: "Delivered on Sat, 8 Nov",
    },
    payment: "Payment Cleared",
    paymentMethod: "UPI",
    deliveryCharge: 0,
    address: DEFAULT_DELIVERY_ADDRESS,
    timelineDetails: {
      placed: { date: "5 Nov 2026", time: "10:00 AM", location: "Online Order · Bathinda" },
      packed: { date: "5 Nov 2026", time: "03:20 PM", location: "Vardhman Store, Main Road, Nai Basti" },
      shipped: { date: "6 Nov 2026", time: "10:15 AM", location: "Bathinda Dispatch Hub" },
      "out-for-delivery": { date: "8 Nov 2026", time: "09:10 AM", location: "Local Delivery Partner · Model Town" },
      delivered: { date: "8 Nov 2026", time: "01:35 PM", location: "Delivered to customer · Bathinda" },
    },
    exchangeAvailable: "Exchange available till 27 Nov",
  },
  {
    id: "VU-23980",
    status: "delivered",
    statusLabel: "Delivered",
    date: "2026-10-24",
    formattedDate: "24 Oct 2026",
    total: 520,
    items: [
      {
        productId: "prod-001",
        name: "Full-Sleeve Oxford Cotton Shirt",
        image: "/images/products/oxford-shirt.jpg",
        price: 430,
        qty: 1,
        size: "30",
        school: "Greenfield Public",
      },
      {
        productId: "prod-016",
        name: "Woven Crest Formal Necktie",
        image: "/images/products/necktie.jpg",
        price: 90,
        qty: 1,
        size: "Standard",
        school: "Greenfield Public",
      },
    ],
    moreItems: 0,
    tracking: {
      current: 4,
      steps: ["Placed", "Packed", "Shipped", "Delivered"],
      eta: "Delivered on Tue, 27 Oct",
    },
    payment: "Payment Cleared",
    paymentMethod: "Card",
    deliveryCharge: 0,
    address: DEFAULT_DELIVERY_ADDRESS,
    timelineDetails: {
      placed: { date: "24 Oct 2026", time: "01:12 PM", location: "Online Order · Bathinda" },
      packed: { date: "24 Oct 2026", time: "05:50 PM", location: "Vardhman Store, Main Road, Nai Basti" },
      shipped: { date: "25 Oct 2026", time: "11:00 AM", location: "Bathinda Dispatch Hub" },
      "out-for-delivery": { date: "27 Oct 2026", time: "09:40 AM", location: "Local Delivery Partner · Model Town" },
      delivered: { date: "27 Oct 2026", time: "03:05 PM", location: "Delivered to customer · Bathinda" },
    },
    exchangeAvailable: "Exchange window closed",
  },
  {
    id: "VU-23840",
    status: "delivered",
    statusLabel: "Delivered",
    date: "2026-10-15",
    formattedDate: "15 Oct 2026",
    total: 2120,
    items: [
      {
        productId: "prod-011",
        name: "Wool-Blend Winter Blazer",
        image: "/images/products/winter-blazer.jpg",
        price: 1650,
        qty: 1,
        size: "34",
        school: "DAV Public School",
      },
      {
        productId: "prod-005",
        name: "Pleated Heavy Trousers",
        image: "/images/products/pleated-trousers.jpg",
        price: 470,
        qty: 1,
        size: "32",
        school: "DAV Public School",
      },
    ],
    moreItems: 0,
    tracking: {
      current: 4,
      steps: ["Placed", "Packed", "Shipped", "Delivered"],
      eta: "Delivered on Sat, 18 Oct",
    },
    payment: "Payment Cleared",
    paymentMethod: "UPI",
    deliveryCharge: 0,
    address: DEFAULT_DELIVERY_ADDRESS,
    timelineDetails: {
      placed: { date: "15 Oct 2026", time: "09:45 AM", location: "Online Order · Bathinda" },
      packed: { date: "15 Oct 2026", time: "04:00 PM", location: "Vardhman Store, Main Road, Nai Basti" },
      shipped: { date: "16 Oct 2026", time: "10:30 AM", location: "Bathinda Dispatch Hub" },
      "out-for-delivery": { date: "18 Oct 2026", time: "08:50 AM", location: "Local Delivery Partner · Model Town" },
      delivered: { date: "18 Oct 2026", time: "12:20 PM", location: "Delivered to customer · Bathinda" },
    },
    exchangeAvailable: "Exchange window closed",
  },

  // --- CANCELLED ORDERS (2 orders) ---
  {
    id: "VU-23510",
    status: "cancelled",
    statusLabel: "Cancelled",
    date: "2026-09-28",
    formattedDate: "28 Sep 2026",
    total: 880,
    items: [
      {
        productId: "prod-013",
        name: "V-Neck Knit Sweater",
        image: "/images/products/knit-sweater.jpg",
        price: 880,
        qty: 1,
        size: "30",
        school: "Modern Day Public School",
      },
    ],
    moreItems: 0,
    tracking: {
      current: 0,
      steps: ["Placed", "Cancelled"],
      eta: "Refund processed to source account",
    },
    payment: "Refund Completed",
    paymentMethod: "UPI",
    deliveryCharge: 0,
    address: DEFAULT_DELIVERY_ADDRESS,
    note: "Cancelled by parent - size reorder placed",
    cancellationReason: "Cancelled by parent - size reorder placed",
    refundNote: "Refund processed to the original payment method (5-7 working days).",
  },
  {
    id: "VU-23420",
    status: "cancelled",
    statusLabel: "Cancelled",
    date: "2026-09-14",
    formattedDate: "14 Sep 2026",
    total: 410,
    items: [
      {
        productId: "prod-004",
        name: "Girls' Peter-Pan Collar Blouse",
        image: "/images/products/peter-pan-blouse.jpg",
        price: 410,
        qty: 1,
        size: "26",
        school: "St. Mary's Convent",
      },
    ],
    moreItems: 0,
    tracking: {
      current: 0,
      steps: ["Placed", "Cancelled"],
      eta: "Cancelled prior to warehouse packing",
    },
    payment: "Payment Cleared",
    paymentMethod: "Card",
    deliveryCharge: 0,
    address: DEFAULT_DELIVERY_ADDRESS,
    note: "Duplicate order cancelled by customer",
    cancellationReason: "Duplicate order cancelled by customer",
    refundNote: "If paid, your refund will be processed to the original payment method (5-7 working days).",
  },
];

export function getOrderById(orderId) {
  const found = orders.find((o) => o.id === orderId);
  if (!found) return null;
  const itemsSubtotal = found.items.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );
  return {
    ...found,
    itemsSubtotal,
    timeline: buildOrderTimeline(found),
  };
}

export const orderTabs = [
  { id: "ongoing", label: "ONGOING" },
  { id: "delivered", label: "DELIVERED" },
  { id: "cancelled", label: "CANCELLED" },
];
