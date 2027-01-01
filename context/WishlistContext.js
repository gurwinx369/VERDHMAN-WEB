"use client";

import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useState,
  useMemo,
} from "react";
import { isMockMode } from "@/services/apiClient";
import { userService } from "@/services/userService";
import { mapProductDTO } from "@/services/productService";
import { useAuth } from "./AuthContext";

const WishlistContext = createContext(null);
const STORAGE_KEY = "vardhman-wishlist";

function readLocalWishlist() {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalWishlist(list) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

export function WishlistProvider({ children }) {
  const mock = isMockMode();
  const { isSignedIn, isHydrated } = useAuth();
  const [wishlist, setWishlist] = useState([]);

  useEffect(() => {
    if (!isHydrated) return;
    let active = true;
    if (mock || !isSignedIn) {
      Promise.resolve().then(() => {
        if (active) setWishlist(readLocalWishlist());
      });
      return () => {
        active = false;
      };
    }

    userService.getWishlist().then((res) => {
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        const mapped = res.data.map(mapProductDTO).filter(Boolean);
        setWishlist(mapped);
        writeLocalWishlist(mapped);
      } else {
        setWishlist(readLocalWishlist());
      }
    });
    return () => {
      active = false;
    };
  }, [isHydrated, isSignedIn, mock]);

  const syncRemote = useCallback(
    async (next) => {
      writeLocalWishlist(next);
      if (!mock && isSignedIn) {
        const ids = next
          .map((item) => String(item.productId || item.id))
          .filter((id) => /^[0-9a-f-]{36}$/i.test(id));
        await userService.saveWishlist(ids);
      }
    },
    [mock, isSignedIn]
  );

  const toggleWishlist = useCallback(
    (product) => {
      setWishlist((prev) => {
        const targetId = String(product.productId || product.id);
        const exists = prev.some((item) => String(item.productId || item.id) === targetId);
        const next = exists
          ? prev.filter((item) => String(item.productId || item.id) !== targetId)
          : [...prev, product];
        syncRemote(next);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("vardhman-toast", {
              detail: {
                message: exists ? "Removed from wishlist" : "Added to wishlist",
                type: "info",
              },
            })
          );
        }
        return next;
      });
    },
    [syncRemote]
  );

  const removeFromWishlist = useCallback(
    (id) => {
      setWishlist((prev) => {
        const next = prev.filter((item) => String(item.productId || item.id) !== String(id));
        syncRemote(next);
        return next;
      });
    },
    [syncRemote]
  );

  const isWishlisted = useCallback(
    (id) => wishlist.some((item) => String(item.productId || item.id) === String(id)),
    [wishlist]
  );

  const value = useMemo(
    () => ({ wishlist, toggleWishlist, removeFromWishlist, isWishlisted }),
    [wishlist, toggleWishlist, removeFromWishlist, isWishlisted]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used within WishlistProvider");
  return context;
}
