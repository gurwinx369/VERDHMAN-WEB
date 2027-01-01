"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Package,
  Heart,
  User,
  MapPin,
  Globe,
  Bell,
  Shield,
  Smartphone,
  ChevronRight,
  LogOut,
  Pencil,
} from "lucide-react";
import { orders as mockOrders } from "@/data/orders";
import { isMockMode } from "@/services/apiClient";
import { orderService } from "@/services/orderService";
import { useWishlist } from "@/context/WishlistContext";
import { useProfile } from "@/context/ProfileContext";
import { useAuth } from "@/context/AuthContext";
import MockSignInCard from "@/components/auth/MockSignInCard";
import ProfileModal from "@/components/profile/ProfileModal";

const ACTIVE_ORDER_STATUSES = new Set([
  "placed",
  "accepted",
  "packed",
  "shipped",
  "out-for-delivery",
]);

function AccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mock = isMockMode();
  const { wishlist } = useWishlist();
  const { profile } = useProfile();
  const { isSignedIn, isHydrated, signOut } = useAuth();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeOrdersCount, setActiveOrdersCount] = useState(() =>
    mock
      ? mockOrders.filter((o) => ACTIVE_ORDER_STATUSES.has(o.status)).length
      : null
  );

  useEffect(() => {
    if (mock || !isHydrated || !isSignedIn) return;
    let active = true;
    orderService.getOrders({ limit: 50 }).then((res) => {
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        setActiveOrdersCount(
          res.data.filter((o) => ACTIVE_ORDER_STATUSES.has(o.status)).length
        );
      } else {
        setActiveOrdersCount(0);
      }
    });
    return () => {
      active = false;
    };
  }, [mock, isHydrated, isSignedIn]);

  const handleSignInSuccess = () => {
    const nextParam = searchParams.get("next");
    if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
      router.replace(nextParam);
    }
  };

  const handleLogout = () => {
    setIsEditModalOpen(false);
    signOut();
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-10 md:py-16 min-h-[50vh]" />
    );
  }

  if (!isSignedIn) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-10 md:py-16">
        <MockSignInCard
          title="Sign in to your account"
          subtitle="Manage your profile, saved addresses, orders, and wishlist."
          onSuccess={handleSignInSuccess}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-6 md:py-10 space-y-6">
      {/* Desktop 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
        {/* Left Column: Profile Card + Quick Tiles */}
        <div className="space-y-4">
          {/* Profile Card with Pencil Edit Button */}
          <div className="relative bg-surface border border-line rounded-card p-6 flex flex-col items-center text-center shadow-soft">
            {/* Pencil button */}
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              aria-label="Edit Profile"
              className="absolute top-4 right-4 w-8 h-8 rounded-full border border-line bg-surface hover:bg-tile text-muted hover:text-brand flex items-center justify-center transition shadow-xs"
            >
              <Pencil size={14} />
            </button>

            {/* Circular Avatar */}
            <div className="w-20 h-20 rounded-full bg-brand text-white text-2xl font-bold flex items-center justify-center ring-4 ring-brand-tint shadow-soft mb-3">
              {profile.initial || "R"}
            </div>

            <h1 className="text-xl md:text-2xl font-bold text-ink tracking-tight">
              Hey, {profile.name}
            </h1>
            <p className="text-xs text-muted mt-1 font-tabular">{profile.phone}</p>
            <p className="text-xs text-muted">{profile.email}</p>

            {Array.isArray(profile.linkedSchools) && profile.linkedSchools.length > 0 && (
              <div className="mt-4 pt-3 border-t border-line w-full text-xs text-muted">
                Linked schools:{" "}
                <span className="font-semibold text-ink">
                  {profile.linkedSchools.join(", ")}
                </span>
              </div>
            )}
          </div>

          {/* Quick Action Tiles: My Orders & My Wishlist */}
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/orders"
              className="bg-surface border border-line rounded-card p-4 flex flex-col items-center text-center hover:border-brand hover:shadow-card transition duration-150 group"
            >
              <div className="w-10 h-10 rounded-full bg-brand-tint text-brand flex items-center justify-center mb-2 group-hover:scale-105 transition">
                <Package size={20} strokeWidth={1.8} />
              </div>
              <span className="text-xs md:text-sm font-bold text-ink">
                My Orders
              </span>
              <span className="text-[10px] text-brand font-semibold mt-0.5 font-tabular">
                {activeOrdersCount === null ? "View all" : `${activeOrdersCount} active`}
              </span>
            </Link>

            <Link
              href="/wishlist"
              className="bg-surface border border-line rounded-card p-4 flex flex-col items-center text-center hover:border-brand hover:shadow-card transition duration-150 group"
            >
              <div className="w-10 h-10 rounded-full bg-brand-tint text-brand flex items-center justify-center mb-2 group-hover:scale-105 transition">
                <Heart size={20} strokeWidth={1.8} />
              </div>
              <span className="text-xs md:text-sm font-bold text-ink">
                My Wishlist
              </span>
              <span className="text-[10px] text-brand font-semibold mt-0.5 font-tabular">
                {wishlist.length} {wishlist.length === 1 ? "item" : "items"}
              </span>
            </Link>
          </div>
        </div>

        {/* Right Column: Settings Groups */}
        <div className="lg:col-span-2 space-y-5">
          {/* Group 1: Profile Settings */}
          <div className="bg-surface border border-line rounded-card p-4 md:p-6 shadow-soft">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted mb-3">
              Profile settings
            </h2>

            <div className="divide-y divide-line">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="w-full py-3 flex items-center justify-between text-left hover:text-brand transition group"
              >
                <div className="flex items-center gap-3 text-ink group-hover:text-brand">
                  <User size={18} strokeWidth={1.5} className="text-muted group-hover:text-brand" />
                  <span className="text-sm font-medium">Edit profile</span>
                </div>
                <ChevronRight size={16} className="text-muted" />
              </button>

              <Link
                href="/checkout/address"
                className="w-full py-3 flex items-center justify-between text-left hover:text-brand transition group"
              >
                <div className="flex items-center gap-3 text-ink group-hover:text-brand">
                  <MapPin size={18} strokeWidth={1.5} className="text-muted group-hover:text-brand" />
                  <span className="text-sm font-medium">Saved addresses</span>
                </div>
                <ChevronRight size={16} className="text-muted" />
              </Link>

              <button
                type="button"
                onClick={() => alert("Language switcher: English (Default)")}
                className="w-full py-3 flex items-center justify-between text-left hover:text-brand transition group"
              >
                <div className="flex items-center gap-3 text-ink group-hover:text-brand">
                  <Globe size={18} strokeWidth={1.5} className="text-muted group-hover:text-brand" />
                  <span className="text-sm font-medium">Change language</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted">
                  <span>{profile.language || "English"}</span>
                  <ChevronRight size={16} />
                </div>
              </button>

              <Link
                href="/notifications"
                className="w-full py-3 flex items-center justify-between text-left hover:text-brand transition group"
              >
                <div className="flex items-center gap-3 text-ink group-hover:text-brand">
                  <Bell size={18} strokeWidth={1.5} className="text-muted group-hover:text-brand" />
                  <span className="text-sm font-medium">Notification settings</span>
                </div>
                <ChevronRight size={16} className="text-muted" />
              </Link>
            </div>
          </div>

          {/* Group 2: Privacy & Security */}
          <div className="bg-surface border border-line rounded-card p-4 md:p-6 shadow-soft">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted mb-3">
              Privacy & security
            </h2>

            <div className="divide-y divide-line">
              <Link
                href="/privacy"
                className="w-full py-3 flex items-center justify-between text-left hover:text-brand transition group"
              >
                <div className="flex items-center gap-3 text-ink group-hover:text-brand">
                  <Shield size={18} strokeWidth={1.5} className="text-muted group-hover:text-brand" />
                  <span className="text-sm font-medium">Privacy center</span>
                </div>
                <ChevronRight size={16} className="text-muted" />
              </Link>

              <button
                type="button"
                onClick={() =>
                  alert(
                    mock
                      ? `Active devices: ${profile.devices || 2} devices connected`
                      : "You are signed in on this browser session."
                  )
                }
                className="w-full py-3 flex items-center justify-between text-left hover:text-brand transition group"
              >
                <div className="flex items-center gap-3 text-ink group-hover:text-brand">
                  <Smartphone size={18} strokeWidth={1.5} className="text-muted group-hover:text-brand" />
                  <span className="text-sm font-medium">Manage devices</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted">
                  <span>
                    {mock
                      ? `${profile.devices || 2} active devices`
                      : "Current session"}
                  </span>
                  <ChevronRight size={16} />
                </div>
              </button>
            </div>
          </div>

          {/* Red LOG OUT button */}
          <div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-3 px-6 rounded-btn bg-brand text-white font-bold text-xs uppercase tracking-wider hover:bg-brand-dark transition duration-150 flex items-center justify-center gap-2 active:scale-[0.98] shadow-soft"
            >
              <LogOut size={16} />
              LOG OUT
            </button>
          </div>

          {/* Footer Version Notice */}
          <p className="text-center text-[11px] text-muted pt-2 font-tabular">
            Version 2.0.1 (Build 12) · Vardhman Uniforms since 1979
          </p>
        </div>
      </div>

      {/* Profile Edit Modal / Bottom Sheet */}
      {isEditModalOpen && (
        <ProfileModal onClose={() => setIsEditModalOpen(false)} />
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-10 md:py-16 min-h-[50vh]" />
      }
    >
      <AccountContent />
    </Suspense>
  );
}
