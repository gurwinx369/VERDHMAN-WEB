"use client";

import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from "react";
import { SAMPLE_NOTIFICATIONS } from "@/data/notifications";

const NotificationContext = createContext(null);

// Bumped to v2 so cached notifications pick up /orders/[orderId] links & updated phone
const STORAGE_KEY = "vardhman-notifications-v2";
const NOTIF_EVENT = "vardhman-notifications-update";
const DEFAULT_JSON = JSON.stringify(SAMPLE_NOTIFICATIONS);

function subscribe(callback) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(NOTIF_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(NOTIF_EVENT, callback);
  };
}

function getSnapshot() {
  if (typeof window === "undefined") return DEFAULT_JSON;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw !== null ? raw : DEFAULT_JSON;
  } catch {
    return DEFAULT_JSON;
  }
}

function getServerSnapshot() {
  return DEFAULT_JSON;
}

export function NotificationProvider({ children }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const notifications = useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : SAMPLE_NOTIFICATIONS;
    } catch {
      return SAMPLE_NOTIFICATIONS;
    }
  }, [raw]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const saveList = useCallback((nextList) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
      window.dispatchEvent(new Event(NOTIF_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const markAsRead = useCallback(
    (id) => {
      const nextList = notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
      saveList(nextList);
    },
    [notifications, saveList]
  );

  const markAllAsRead = useCallback(() => {
    const nextList = notifications.map((n) => ({ ...n, read: true }));
    saveList(nextList);
  }, [notifications, saveList]);

  const replaceNotifications = useCallback(
    (nextList) => {
      saveList(nextList);
    },
    [saveList]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      markAsRead,
      markAllAsRead,
      replaceNotifications,
    }),
    [notifications, unreadCount, markAsRead, markAllAsRead, replaceNotifications]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }
  return ctx;
}
