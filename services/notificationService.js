/**
 * Frontend-only Notifications Service (SAMPLE DATA + localStorage)
 * Ready to swap with real backend endpoints later.
 */

import { isMockMode, createSuccessResponse, createErrorResponse } from "./apiClient";
import { SAMPLE_NOTIFICATIONS } from "@/data/notifications";

// Bumped to v2 so cached notifications pick up /orders/[orderId] links & updated phone
const STORAGE_KEY = "vardhman-notifications-v2";
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getDefaultNotifications() {
  return isMockMode() ? SAMPLE_NOTIFICATIONS : [];
}

function readStoredNotifications() {
  const fallback = getDefaultNotifications();
  if (!isMockMode()) return [];
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    return fallback;
  } catch {
    return fallback;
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
  async getNotifications({ simulateError = false } = {}) {
    await delay(220);
    if (simulateError) {
      return createErrorResponse("Could not load notifications. Please try again.");
    }
    return createSuccessResponse(readStoredNotifications());
  },

  async markAsRead(id) {
    const list = readStoredNotifications();
    const updated = list.map((item) =>
      item.id === id ? { ...item, read: true } : item
    );
    writeStoredNotifications(updated);
    return createSuccessResponse(updated);
  },

  async markAllAsRead() {
    const list = readStoredNotifications();
    const updated = list.map((item) => ({ ...item, read: true }));
    writeStoredNotifications(updated);
    return createSuccessResponse(updated);
  },

  async deleteNotification(id) {
    const list = readStoredNotifications();
    const index = list.findIndex((item) => item.id === id);
    const removed = index >= 0 ? list[index] : null;
    const updated = list.filter((item) => item.id !== id);
    writeStoredNotifications(updated);
    return createSuccessResponse({ list: updated, removed, index });
  },

  async restoreNotification(item, index = 0) {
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

  async deleteByTab(tab) {
    const list = readStoredNotifications();
    const updated =
      tab === "orders"
        ? list.filter((item) => item.category !== "orders")
        : tab === "news"
        ? list.filter((item) => item.category !== "news")
        : [];
    writeStoredNotifications(updated);
    return createSuccessResponse(updated);
  },

  getUnreadCount() {
    return readStoredNotifications().filter((item) => !item.read).length;
  },
};
