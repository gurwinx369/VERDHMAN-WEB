/**
 * FAQ Data (Grouped under Orders, Delivery, Exchange, Account)
 * Policy values are read directly from lib/shopConfig.js so every page stays in sync.
 */

import { shopConfig } from "@/lib/shopConfig";

export const FAQ_CATEGORIES = ["Orders", "Delivery", "Exchange", "Account"];

export const FAQ_ITEMS = [
  {
    id: "faq-delivery-area",
    category: "Delivery",
    question: "Where do you deliver?",
    answer: `In ${shopConfig.address.city} only.`,
  },
  {
    id: "faq-delivery-time",
    category: "Delivery",
    question: "When will my order arrive?",
    answer:
      "After the shop confirms your order, you will see the delivery date and time.",
  },
  {
    id: "faq-delivery-charge",
    category: "Delivery",
    question: "What is the delivery charge?",
    // DUMMY - replace before launch (value comes from lib/shopConfig.js)
    answer: `${shopConfig.deliveryChargeText}.`,
  },
  {
    id: "faq-payment-methods",
    category: "Orders",
    question: "How can I pay?",
    // DUMMY - replace before launch (value comes from lib/shopConfig.js)
    answer: `${shopConfig.paymentModesText}.`,
  },
  {
    id: "faq-cancel-order",
    category: "Orders",
    question: "Can I cancel my order?",
    // DUMMY - replace before launch (value comes from lib/shopConfig.js)
    answer: `Yes, before it is shipped. Refunds take ${shopConfig.refundTime}.`,
  },
  {
    id: "faq-exchange-size",
    category: "Exchange",
    question: "Can I exchange a size?",
    // DUMMY - replace before launch (value comes from lib/shopConfig.js)
    answer: `After delivery, for the same product in another size or colour, within ${shopConfig.exchangeWindow}.`,
  },
  {
    id: "faq-account-needed",
    category: "Account",
    question: "Do I need an account?",
    answer: "Only when you place an order.",
  },
];
