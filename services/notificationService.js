/**
 * Notifications Service
 * Live mode: backed by /api/v1/user/notifications (strictly user-scoped on backend).
 * Mock mode: SAMPLE_NOTIFICATIONS + localStorage for offline preview only.
 */

import {
  isMockMode,
  apiClient,
  createSuccessResponse,
  createErrorResponse,
} from "./apiClient";
import { SAMPLE_NOTIFICATIONS } from "@/data/notifications";

const STORAGE_KEY = "vardhman-notifications-v2";
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const IST_TIME_FORMAT = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const IST_DATE_FORMAT = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
});

function formatNotificationTime(rawTime, group) {
  if (!rawTime) return "";
  const date = new Date(rawTime);
  if (Number.isNaN(date.getTime())) return String(rawTime);
  if (group === "today" || group === "yesterday") {
    return IST_TIME_FORMAT.format(date).toUpperCase();
  }
  return IST_DATE_FORMAT.format(date);
}

function sanitizeHref(raw, fallback = "/orders") {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  return trimmed;
}

export function mapNotificationDTO(raw) {
  if (!raw) return null;
  const group =
    raw.group === "today" || raw.group === "yesterday" || raw.group === "earlier"
      ? raw.group
      : "earlier";
  return {
    id: String(raw.id),
    category: raw.category === "news" ? "news" : "orders",
    type: String(raw.type || "order_placed"),
    statusLabel: String(raw.statusLabel || "Update"),
    read: Boolean(raw.read),
    group,
    title: String(raw.title || "Notification"),
    message: String(raw.message || raw.body || ""),
    time: formatNotificationTime(raw.time || raw.createdAt, group),
    rawTime: raw.time || raw.createdAt || "",
    href: sanitizeHref(raw.href, raw.orderId ? `/orders/${raw.orderId}` : "/orders"),
    orderId: raw.orderId || null,
  };
}

function readStoredNotifications() {
  if (typeof window === "undefined") return SAMPLE_NOTIFICATIONS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    return SAMPLE_NOTIFICATIONS;
  } catch {
    return SAMPLE_NOTIFICATIONS;
  }
}

function writeStoredNotifications(list) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export const notificationService = {
  async getNotifications({ category = "all", page = 1, limit = 50, simulateError = false } = {}) {
    if (isMockMode()) {
      await delay(220);
      if (simulateError) {
        return createErrorResponse("Could not load notifications. Please try again.");
      }
      return createSuccessResponse(readStoredNotifications());
    }

    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(limit));
    if (category && category !== "all") {
      params.set("category", category);
    }

    const res = await apiClient.get(`user/notifications?${params.toString()}`);
    if (!res.success) return res;
    const rows = Array.isArray(res.data) ? res.data : [];
    return createSuccessResponse(rows.map(mapNotificationDTO).filter(Boolean));
  },

  async markAsRead(id) {
    if (isMockMode()) {
      const list = readStoredNotifications();
      const updated = list.map((item) =>
        item.id === id ? { ...item, read: true } : item
      );
      writeStoredNotifications(updated);
      return createSuccessResponse(updated);
    }
    return apiClient.post(`user/notifications/${encodeURIComponent(String(id))}/read`);
  },

  async markAllAsRead() {
    if (isMockMode()) {
      const list = readStoredNotifications();
      const updated = list.map((item) => ({ ...item, read: true }));
      writeStoredNotifications(updated);
      return createSuccessResponse(updated);
    }
    return apiClient.post("user/notifications/mark-all-read");
  },

  async deleteNotification(id) {
    if (isMockMode()) {
      const list = readStoredNotifications();
      const index = list.findIndex((item) => item.id === id);
      const removed = index >= 0 ? list[index] : null;
      const updated = list.filter((item) => item.id !== id);
      writeStoredNotifications(updated);
      return createSuccessResponse({ list: updated, removed, index });
    }
    return apiClient.delete(`user/notifications/${encodeURIComponent(String(id))}`);
  },

  async restoreNotification(item, index = 0) {
    if (!isMockMode()) {
      return createSuccessResponse([]);
    }
    const list = readStoredNotifications();
    if (!item || list.some((n) => n.id === item.id)) {
      return createSuccessResponse(list);
    }
    const next = [...list];
    const safeIndex = Math.max(0, Math.min(index, next.length));
    next.splice(safeIndex, 0, item);
    writeStoredNotifications(next);
    return createSuccessResponse(next);
  },

  async deleteByTab(tab = "all") {
    const safeTab = tab === "orders" || tab === "news" ? tab : "all";
    if (isMockMode()) {
      const list = readStoredNotifications();
      const updated =
        safeTab === "orders"
          ? list.filter((item) => item.category !== "orders")
          : safeTab === "news"
          ? list.filter((item) => item.category !== "news")
          : [];
      writeStoredNotifications(updated);
      return createSuccessResponse(updated);
    }
    return apiClient.delete(`user/notifications?category=${encodeURIComponent(safeTab)}`);
  },

  getUnreadCount() {
    if (!isMockMode()) return 0;
    return readStoredNotifications().filter((item) => !item.read).length;
  },
};
