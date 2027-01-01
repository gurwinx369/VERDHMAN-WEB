"use client";

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { SAMPLE_NOTIFICATIONS } from "@/data/notifications";
import { isMockMode } from "@/services/apiClient";
import { notificationService } from "@/services/notificationService";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext(null);

const STORAGE_KEY = "vardhman-notifications-v2";

function readMockList() {
  if (typeof window === "undefined") return SAMPLE_NOTIFICATIONS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to mock sample list in mock mode only
  }
  return SAMPLE_NOTIFICATIONS;
}

export function NotificationProvider({ children }) {
  const mock = isMockMode();
  const { isSignedIn, isHydrated } = useAuth();

  const [notifications, setNotifications] = useState(mock ? SAMPLE_NOTIFICATIONS : []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const persistMock = useCallback((nextList) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!isHydrated) return;

    if (mock) {
      setNotifications(readMockList());
      setError("");
      setLoading(false);
      return;
    }

    if (!isSignedIn) {
      setNotifications([]);
      setError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    const res = await notificationService.getNotifications();
    if (res.success && Array.isArray(res.data)) {
      setNotifications(res.data);
    } else {
      setError(res.error?.message || "Unable to load notifications.");
    }
    setLoading(false);
  }, [isHydrated, isSignedIn, mock]);

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;

    (async () => {
      await Promise.resolve();
      if (!active) return;

      if (mock) {
        setNotifications(readMockList());
        setError("");
        setLoading(false);
        return;
      }

      if (!isSignedIn) {
        setNotifications([]);
        setError("");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      const res = await notificationService.getNotifications();
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        setNotifications(res.data);
      } else {
        setError(res.error?.message || "Unable to load notifications.");
      }
      setLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [isHydrated, isSignedIn, mock]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAsRead = useCallback(
    (id) => {
      setNotifications((prev) => {
        const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
        if (mock) persistMock(next);
        return next;
      });
    },
    [mock, persistMock]
  );

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      if (mock) persistMock(next);
      return next;
    });
  }, [mock, persistMock]);

  const replaceNotifications = useCallback(
    (nextList) => {
      const safeList = Array.isArray(nextList) ? nextList : [];
      setNotifications(safeList);
      if (mock) persistMock(safeList);
    },
    [mock, persistMock]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
      replaceNotifications,
    }),
    [
      notifications,
      unreadCount,
      loading,
      error,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
      replaceNotifications,
    ]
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
