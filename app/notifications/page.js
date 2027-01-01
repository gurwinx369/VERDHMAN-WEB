"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Bell,
  Package,
  CheckCircle2,
  XCircle,
  Box,
  Truck,
  Ban,
  GraduationCap,
  Sparkles,
  RefreshCw,
  AlertCircle,
  LogOut,
  CheckCheck,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import MockSignInCard from "@/components/auth/MockSignInCard";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";
import { notificationService } from "@/services/notificationService";
import { isMockMode } from "@/services/apiClient";
import { cn } from "@/lib/cn";

const NOTIFICATION_TABS = [
  { id: "all", label: "All" },
  { id: "orders", label: "Orders" },
  { id: "news", label: "What's new" },
];

const GROUP_ORDER = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "earlier", label: "Earlier" },
];

const TAB_LABELS = {
  all: "all",
  orders: "Orders",
  news: "What's new",
};

const TYPE_META = {
  order_placed: {
    Icon: Package,
    badgeClass: "bg-tile text-ink border-line",
    iconWrapClass: "bg-tile text-ink border-line",
  },
  order_confirmed: {
    Icon: CheckCircle2,
    badgeClass: "bg-success-tint text-success border-green-200",
    iconWrapClass: "bg-success-tint text-success border-green-200",
  },
  order_rejected: {
    Icon: XCircle,
    badgeClass: "bg-brand-tint text-brand border-brand-line",
    iconWrapClass: "bg-brand-tint text-brand border-brand-line",
  },
  order_packed: {
    Icon: Box,
    badgeClass: "bg-warning-tint text-warning border-amber-200",
    iconWrapClass: "bg-warning-tint text-warning border-amber-200",
  },
  order_shipped: {
    Icon: Truck,
    badgeClass: "bg-warning-tint text-warning border-amber-200",
    iconWrapClass: "bg-warning-tint text-warning border-amber-200",
  },
  order_out_for_delivery: {
    Icon: Truck,
    badgeClass: "bg-brand-tint text-brand border-brand-line",
    iconWrapClass: "bg-brand-tint text-brand border-brand-line",
  },
  order_delivered: {
    Icon: CheckCircle2,
    badgeClass: "bg-success-tint text-success border-green-200",
    iconWrapClass: "bg-success-tint text-success border-green-200",
  },
  order_cancelled: {
    Icon: Ban,
    badgeClass: "bg-tile text-muted border-line",
    iconWrapClass: "bg-tile text-muted border-line",
  },
  new_school: {
    Icon: GraduationCap,
    badgeClass: "bg-brand-tint text-brand border-brand-line",
    iconWrapClass: "bg-brand-tint text-brand border-brand-line",
  },
  new_uniforms: {
    Icon: Sparkles,
    badgeClass: "bg-tile text-ink border-line",
    iconWrapClass: "bg-tile text-ink border-line",
  },
};

const UNDO_DURATION_MS = 5000;

export default function NotificationsPage() {
  const { isSignedIn, isHydrated, authUser, signOut } = useAuth();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    replaceNotifications,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletedUndo, setDeletedUndo] = useState(null); // { item, index }

  const undoTimerRef = useRef(null);
  const confirmCancelRef = useRef(null);

  const clearUndoTimer = useCallback(() => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearUndoTimer();
  }, [clearUndoTimer]);

  // Close inline delete-all confirmation on Escape
  useEffect(() => {
    if (!confirmDeleteOpen) return;
    requestAnimationFrame(() => {
      confirmCancelRef.current?.focus();
    });
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setConfirmDeleteOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [confirmDeleteOpen]);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await notificationService.getNotifications();
    if (res.success && Array.isArray(res.data)) {
      replaceNotifications(res.data);
    } else {
      setError(res.error?.message || "Could not load notifications.");
    }
    setLoading(false);
  }, [replaceNotifications]);

  useEffect(() => {
    if (!isSignedIn) return;
    let active = true;
    notificationService.getNotifications().then((res) => {
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        replaceNotifications(res.data);
      } else {
        setError(res.error?.message || "Could not load notifications.");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isSignedIn, replaceNotifications]);

  const handleMarkAll = async () => {
    if (unreadCount === 0) return;
    await notificationService.markAllAsRead();
    markAllAsRead();
  };

  const handleOpenItem = async (item) => {
    if (!item.read) {
      await notificationService.markAsRead(item.id);
      markAsRead(item.id);
    }
  };

  const handleDeleteOne = async (item) => {
    const res = await notificationService.deleteNotification(item.id);
    if (res.success && res.data) {
      replaceNotifications(res.data.list);
      setConfirmDeleteOpen(false);
      clearUndoTimer();
      if (res.data.removed) {
        setDeletedUndo({
          item: res.data.removed,
          index: res.data.index,
        });
        undoTimerRef.current = setTimeout(() => {
          setDeletedUndo(null);
          undoTimerRef.current = null;
        }, UNDO_DURATION_MS);
      }
    }
  };

  const handleUndoDelete = async () => {
    if (!deletedUndo) return;
    clearUndoTimer();
    const { item, index } = deletedUndo;
    setDeletedUndo(null);
    const res = await notificationService.restoreNotification(item, index);
    if (res.success && Array.isArray(res.data)) {
      replaceNotifications(res.data);
    }
  };

  const handleDismissUndo = () => {
    clearUndoTimer();
    setDeletedUndo(null);
  };

  const handleConfirmDeleteAll = async () => {
    const res = await notificationService.deleteByTab(activeTab);
    if (res.success && Array.isArray(res.data)) {
      replaceNotifications(res.data);
      setConfirmDeleteOpen(false);
      handleDismissUndo();
    }
  };

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    setConfirmDeleteOpen(false);
  };

  const filtered = useMemo(() => {
    if (activeTab === "orders") {
      return notifications.filter((item) => item.category === "orders");
    }
    if (activeTab === "news") {
      return notifications.filter((item) => item.category === "news");
    }
    return notifications;
  }, [notifications, activeTab]);

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      ...group,
      items: filtered.filter((item) => item.group === group.id),
    })).filter((group) => group.items.length > 0);
  }, [filtered]);

  if (!isHydrated) {
    return (
      <div className="mx-auto w-full max-w-[820px] px-4 md:px-6 py-10 md:py-16 min-h-[50vh]" />
    );
  }

  if (!isSignedIn) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-10 md:py-16">
        <MockSignInCard
          title="Sign in to view notifications"
          subtitle="Track order confirmations, delivery updates, and new uniform alerts."
        />
      </div>
    );
  }

  const hasAnyNotifications = notifications.length > 0;
  const hasTabNotifications = filtered.length > 0;

  return (
    <div className="mx-auto w-full max-w-[820px] px-4 md:px-6 py-6 md:py-10 space-y-5 bg-paper text-ink">
      {/* Page Title & Action Row */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
              Notifications
            </h1>
            <p className="text-xs sm:text-sm text-muted mt-0.5">
              Signed in as {authUser?.name || "Customer"}
              {isMockMode() ? " (mock session)" : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={signOut}
            className="motion-btn inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink border border-line bg-surface rounded-pill px-3 py-1.5 shrink-0"
          >
            <LogOut size={13} aria-hidden="true" />
            Sign out
          </button>
        </div>

        {/* Always visible when notifications exist */}
        {!loading && !error && hasAnyNotifications && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleMarkAll}
              disabled={unreadCount === 0}
              className="motion-btn inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:text-brand-dark hover:underline rounded-btn px-2 py-1.5 disabled:text-muted disabled:no-underline disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <CheckCheck size={15} aria-hidden="true" />
              Mark all as read
            </button>

            <span className="h-3.5 w-px bg-line" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              disabled={!hasTabNotifications}
              className="motion-btn inline-flex items-center gap-1.5 text-xs font-bold text-ink hover:text-brand rounded-btn px-2 py-1.5 disabled:text-muted disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Trash2 size={14} aria-hidden="true" />
              Delete all
            </button>
          </div>
        )}

        {/* In-page Delete All Confirmation (no browser popup) */}
        <AnimatePresence initial={false}>
          {confirmDeleteOpen && hasTabNotifications && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              role="alertdialog"
              aria-labelledby="confirm-delete-title"
              className="bg-surface border border-brand-line rounded-card p-4 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <p id="confirm-delete-title" className="text-sm font-bold text-ink">
                  Delete {activeTab === "all" ? "all" : `all ${TAB_LABELS[activeTab]}`} notifications?
                </p>
                <p className="text-xs text-muted">
                  This will remove {filtered.length}{" "}
                  {filtered.length === 1 ? "notification" : "notifications"} from this tab.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  ref={confirmCancelRef}
                  type="button"
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="motion-btn px-3.5 py-2 rounded-btn border border-line bg-surface hover:bg-tile text-xs font-bold text-ink"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteAll}
                  className="motion-btn px-3.5 py-2 rounded-btn bg-brand hover:bg-brand-dark text-white text-xs font-bold uppercase tracking-wider"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={NOTIFICATION_TABS}
        activeTab={activeTab}
        onChange={handleTabChange}
        layoutId="notif-tab"
      />

      {/* Loading State */}
      {loading && (
        <div
          className="space-y-3"
          role="status"
          aria-live="polite"
          aria-label="Loading notifications"
        >
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-surface border border-line rounded-card p-4 flex items-start gap-3 animate-pulse"
            >
              <div className="w-10 h-10 rounded-full bg-tile shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-36 bg-tile rounded" />
                <div className="h-3 w-full max-w-md bg-tile rounded" />
                <div className="h-2.5 w-20 bg-tile rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          className="bg-surface border border-brand-line rounded-card p-8 text-center space-y-3 shadow-soft"
          role="alert"
        >
          <AlertCircle size={36} className="mx-auto text-brand" aria-hidden="true" />
          <h2 className="text-base font-bold text-ink">Unable to load notifications</h2>
          <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto">{error}</p>
          <button
            type="button"
            onClick={loadNotifications}
            className="motion-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && grouped.length === 0 && (
        <div className="bg-surface border border-line rounded-card p-10 text-center space-y-3 shadow-soft">
          <div className="w-14 h-14 rounded-full bg-tile text-muted mx-auto flex items-center justify-center border border-line">
            <Bell size={24} strokeWidth={1.6} aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-ink">No notifications yet</h2>
          <p className="text-xs sm:text-sm text-muted max-w-xs mx-auto">
            Order updates and new uniform alerts will appear here.
          </p>
          <Link
            href="/shop"
            className="motion-btn inline-flex items-center justify-center mt-2 px-6 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark shadow-soft"
          >
            Browse uniforms
          </Link>
        </div>
      )}

      {/* Grouped List */}
      {!loading && !error && grouped.length > 0 && (
        <div className="space-y-6">
          <AnimatePresence initial={false}>
            {grouped.map((group) => (
              <motion.section
                key={group.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                aria-labelledby={`notif-group-${group.id}`}
              >
                <h2
                  id={`notif-group-${group.id}`}
                  className="text-xs font-bold uppercase tracking-wider text-muted mb-2.5 px-1"
                >
                  {group.label}
                </h2>

                <div className="bg-surface border border-line rounded-card divide-y divide-line overflow-hidden shadow-soft">
                  <AnimatePresence initial={false}>
                    {group.items.map((item) => {
                      const meta = TYPE_META[item.type] || TYPE_META.order_placed;
                      const Icon = meta.Icon;

                      return (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className={cn(
                            "flex items-center gap-1 pr-1.5 sm:pr-2.5 hover:bg-tile/70 transition-colors",
                            !item.read && "bg-brand-tint/25"
                          )}
                        >
                          {/* Notification navigation link (sibling to delete button, never nested) */}
                          <Link
                            href={item.href}
                            onClick={() => handleOpenItem(item)}
                            className="flex-1 min-w-0 flex items-start gap-3 sm:gap-4 p-3.5 sm:p-4"
                          >
                            <div
                              className={cn(
                                "w-10 h-10 rounded-full border flex items-center justify-center shrink-0 mt-0.5",
                                meta.iconWrapClass
                              )}
                              aria-hidden="true"
                            >
                              <Icon size={18} strokeWidth={1.8} />
                            </div>

                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-bold text-ink leading-snug">
                                  {item.title}
                                </h3>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-pill border text-[10px] font-bold uppercase tracking-wide",
                                    meta.badgeClass
                                  )}
                                >
                                  <Icon size={10} strokeWidth={2.2} aria-hidden="true" />
                                  {item.statusLabel}
                                </span>
                              </div>

                              <p className="text-xs sm:text-sm text-body leading-snug line-clamp-2">
                                {item.message}
                              </p>

                              <p className="text-[11px] text-muted font-tabular">
                                {item.time}
                              </p>
                            </div>

                            {!item.read && (
                              <span
                                className="w-2.5 h-2.5 rounded-full bg-brand shrink-0 mt-2"
                                aria-label="Unread"
                              />
                            )}
                          </Link>

                          {/* Separate 44×44px delete button */}
                          <button
                            type="button"
                            onClick={() => handleDeleteOne(item)}
                            aria-label={`Delete notification: ${item.title}`}
                            className="motion-btn w-11 h-11 rounded-full flex items-center justify-center text-muted hover:text-brand hover:bg-brand-tint/60 shrink-0"
                          >
                            <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />
                          </button>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </motion.section>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* 5-second Undo Notification Banner */}
      <AnimatePresence>
        {deletedUndo && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            aria-live="polite"
            className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-[190] w-[calc(100%-24px)] max-w-sm bg-ink text-white rounded-card px-4 py-3 shadow-card flex items-center justify-between gap-3"
          >
            <span className="text-xs sm:text-sm font-medium">
              Notification deleted.
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleUndoDelete}
                className="motion-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark"
              >
                <Undo2 size={13} aria-hidden="true" />
                Undo
              </button>
              <button
                type="button"
                onClick={handleDismissUndo}
                aria-label="Dismiss undo message"
                className="p-1.5 rounded-full text-white/70 hover:text-white"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
