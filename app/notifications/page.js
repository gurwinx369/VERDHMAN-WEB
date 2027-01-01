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
import { isMockMode } from "@/services/apiClient";
import { notificationService } from "@/services/notificationService";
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

const EMPTY_STATE_COPY = {
  all: {
    title: "No notifications yet",
    body: "Order updates and store alerts will appear here.",
    ctaLabel: "Browse uniforms",
    ctaHref: "/shop",
  },
  orders: {
    title: "No order updates yet",
    body: "Confirmations and delivery updates appear here after an order is placed.",
    ctaLabel: "View orders",
    ctaHref: "/orders",
  },
  news: {
    title: "No announcements right now",
    body: "Check back for new schools and uniform updates.",
    ctaLabel: "Explore schools",
    ctaHref: "/schools",
  },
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
  const mock = isMockMode();
  const { isSignedIn, isHydrated, authUser, signOut } = useAuth();
  const {
    notifications,
    unreadCount,
    loading,
    error,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    replaceNotifications,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState("all");
  const [actionError, setActionError] = useState("");
  const [busyAction, setBusyAction] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletedUndo, setDeletedUndo] = useState(null); // { item, index }
  const [statusMessage, setStatusMessage] = useState("");

  const undoTimerRef = useRef(null);
  const pendingDeleteRef = useRef(null); // { item, index }
  const notificationsRef = useRef(notifications);
  const confirmCancelRef = useRef(null);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  const clearUndoTimer = useCallback(() => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  const commitPendingDelete = useCallback(async () => {
    clearUndoTimer();
    const pending = pendingDeleteRef.current;
    if (!pending) return;
    pendingDeleteRef.current = null;
    setDeletedUndo(null);

    if (mock) return;

    const res = await notificationService.deleteNotification(pending.item.id);
    if (!res.success && res.error?.status !== 404) {
      // Restore item on genuine server error
      const current = notificationsRef.current;
      if (!current.some((n) => n.id === pending.item.id)) {
        const next = [...current];
        const safeIndex = Math.max(0, Math.min(pending.index, next.length));
        next.splice(safeIndex, 0, pending.item);
        replaceNotifications(next);
      }
      setActionError(res.error?.message || "Could not delete notification. Please try again.");
    }
  }, [clearUndoTimer, mock, replaceNotifications]);

  // Flush any pending 5s delayed delete if user leaves the page
  useEffect(() => {
    const handlePageHide = () => {
      if (pendingDeleteRef.current && !mock) {
        const id = pendingDeleteRef.current.item.id;
        pendingDeleteRef.current = null;
        clearUndoTimer();
        void notificationService.deleteNotification(id);
      }
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      if (pendingDeleteRef.current && !mock) {
        const id = pendingDeleteRef.current.item.id;
        pendingDeleteRef.current = null;
        clearUndoTimer();
        void notificationService.deleteNotification(id);
      } else {
        clearUndoTimer();
      }
    };
  }, [clearUndoTimer, mock]);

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

  const handleMarkAll = async () => {
    if (unreadCount === 0 || busyAction) return;
    setActionError("");
    setBusyAction(true);
    const res = await notificationService.markAllAsRead();
    if (res.success) {
      markAllAsRead();
      setStatusMessage("All notifications marked as read.");
    } else {
      setActionError(res.error?.message || "Could not mark notifications as read.");
    }
    setBusyAction(false);
  };

  const handleOpenItem = async (item) => {
    if (item.read) return;
    markAsRead(item.id);
    if (!mock) {
      const res = await notificationService.markAsRead(item.id);
      if (!res.success) {
        void refreshNotifications();
      }
    }
  };

  const handleDeleteOne = async (item) => {
    setActionError("");
    setConfirmDeleteOpen(false);

    // Commit any earlier pending delete before starting a new 5s undo window
    if (pendingDeleteRef.current) {
      await commitPendingDelete();
    }

    const index = notificationsRef.current.findIndex((n) => n.id === item.id);
    if (index < 0) return;

    if (mock) {
      const res = await notificationService.deleteNotification(item.id);
      if (res.success && res.data) {
        replaceNotifications(res.data.list);
        setDeletedUndo({ item: res.data.removed, index: res.data.index });
        undoTimerRef.current = setTimeout(() => {
          setDeletedUndo(null);
          undoTimerRef.current = null;
        }, UNDO_DURATION_MS);
      }
      return;
    }

    // Live mode: remove immediately, commit DELETE after 5s unless user clicks Undo
    const next = notificationsRef.current.filter((n) => n.id !== item.id);
    replaceNotifications(next);
    pendingDeleteRef.current = { item, index };
    setDeletedUndo({ item, index });
    setStatusMessage("Notification deleted. Undo available for 5 seconds.");
    undoTimerRef.current = setTimeout(() => {
      void commitPendingDelete();
    }, UNDO_DURATION_MS);
  };

  const handleUndoDelete = async () => {
    if (!deletedUndo) return;
    clearUndoTimer();

    if (mock) {
      const { item, index } = deletedUndo;
      setDeletedUndo(null);
      const res = await notificationService.restoreNotification(item, index);
      if (res.success && Array.isArray(res.data)) {
        replaceNotifications(res.data);
      }
      return;
    }

    // Live mode: simply cancel the pending DELETE and restore locally
    const pending = pendingDeleteRef.current || deletedUndo;
    pendingDeleteRef.current = null;
    setDeletedUndo(null);
    const current = notificationsRef.current;
    if (!current.some((n) => n.id === pending.item.id)) {
      const next = [...current];
      const safeIndex = Math.max(0, Math.min(pending.index, next.length));
      next.splice(safeIndex, 0, pending.item);
      replaceNotifications(next);
    }
    setStatusMessage("Notification restored.");
  };

  const handleDismissUndo = () => {
    if (mock) {
      clearUndoTimer();
      setDeletedUndo(null);
      return;
    }
    void commitPendingDelete();
  };

  const handleConfirmDeleteAll = async () => {
    if (busyAction) return;
    setActionError("");
    setBusyAction(true);

    // Discard/commit any queued single delete so counts stay consistent
    clearUndoTimer();
    pendingDeleteRef.current = null;
    setDeletedUndo(null);

    const res = await notificationService.deleteByTab(activeTab);
    if (res.success) {
      if (mock && Array.isArray(res.data)) {
        replaceNotifications(res.data);
      } else {
        const remaining =
          activeTab === "orders"
            ? notifications.filter((item) => item.category !== "orders")
            : activeTab === "news"
            ? notifications.filter((item) => item.category !== "news")
            : [];
        replaceNotifications(remaining);
      }
      setConfirmDeleteOpen(false);
      setStatusMessage(
        activeTab === "all"
          ? "All notifications deleted."
          : `All ${TAB_LABELS[activeTab]} notifications deleted.`
      );
    } else {
      setActionError(res.error?.message || "Could not delete notifications.");
    }
    setBusyAction(false);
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
  const emptyCopy = EMPTY_STATE_COPY[activeTab] || EMPTY_STATE_COPY.all;

  return (
    <div className="mx-auto w-full max-w-[820px] px-4 md:px-6 py-6 md:py-10 space-y-5 bg-paper text-ink">
      {/* Persistent polite status region outside loading container */}
      <div className="sr-only" role="status" aria-live="polite">
        {loading ? "" : statusMessage || (error ? "" : `${filtered.length} notifications shown`)}
      </div>

      {/* Page Title & Action Row */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
              Notifications
            </h1>
            <p className="text-xs sm:text-sm text-muted mt-0.5">
              {mock
                ? `Signed in as ${authUser?.name || "Customer"} (mock session)`
                : authUser?.name
                ? `Order updates and store alerts for ${authUser.name}`
                : "Order updates and store alerts"}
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

        {/* Inline mutation error banner */}
        {actionError && (
          <div
            role="alert"
            className="bg-brand-tint/50 border border-brand-line rounded-card px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-ink"
          >
            <span className="flex items-center gap-2">
              <AlertCircle size={16} className="text-brand shrink-0" aria-hidden="true" />
              {actionError}
            </span>
            <button
              type="button"
              onClick={() => setActionError("")}
              aria-label="Dismiss error"
              className="p-1 rounded-full text-muted hover:text-ink"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Always visible when notifications exist */}
        {!loading && !error && hasAnyNotifications && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleMarkAll}
              disabled={unreadCount === 0 || busyAction}
              className="motion-btn inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:text-brand-dark hover:underline rounded-btn px-2 py-1.5 disabled:text-muted disabled:no-underline disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <CheckCheck size={15} aria-hidden="true" />
              Mark all as read
            </button>

            <span className="h-3.5 w-px bg-line" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              disabled={!hasTabNotifications || busyAction}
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
                  disabled={busyAction}
                  className="motion-btn px-3.5 py-2 rounded-btn border border-line bg-surface hover:bg-tile text-xs font-bold text-ink"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteAll}
                  disabled={busyAction}
                  className="motion-btn px-3.5 py-2 rounded-btn bg-brand hover:bg-brand-dark text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60"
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

      {/* Loading State (inert skeleton container with motion-safe pulse) */}
      {loading && (
        <div
          className="space-y-3"
          aria-busy="true"
          inert={true}
        >
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              aria-hidden="true"
              className="bg-surface border border-line rounded-card p-4 flex items-start gap-3 motion-safe:animate-pulse"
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
            onClick={refreshNotifications}
            className="motion-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Tab-specific Empty State */}
      {!loading && !error && grouped.length === 0 && (
        <div className="bg-surface border border-line rounded-card p-10 text-center space-y-3 shadow-soft">
          <div className="w-14 h-14 rounded-full bg-tile text-muted mx-auto flex items-center justify-center border border-line">
            <Bell size={24} strokeWidth={1.6} aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-ink">{emptyCopy.title}</h2>
          <p className="text-xs sm:text-sm text-muted max-w-xs mx-auto">
            {emptyCopy.body}
          </p>
          <Link
            href={emptyCopy.ctaHref}
            className="motion-btn inline-flex items-center justify-center mt-2 px-6 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark shadow-soft"
          >
            {emptyCopy.ctaLabel}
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

      {/* 5-second Undo Notification Banner (live mode delays DELETE until timer ends) */}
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
