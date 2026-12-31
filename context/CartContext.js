"use client";

import {
  createContext,
  useContext,
  useMemo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { SEED_DEMO_CART } from "@/lib/config";
import { demoCartItems } from "@/data/cart";
import { isMockMode } from "@/services/apiClient";
import { userService } from "@/services/userService";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);
const STORAGE_KEY = "vardhman-cart";

function readLocalCart() {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed : [];
    }
    if (SEED_DEMO_CART) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(demoCartItems));
      return demoCartItems;
    }
    return [];
  } catch {
    return [];
  }
}

function writeLocalCart(items) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

function mapServerCartItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.map((item) => ({
    id: String(item.productId || item.variantId),
    productId: String(item.productId || ""),
    variantId: String(item.variantId),
    name: item.name || "",
    school: item.school || "Universal",
    image: item.image || null,
    size: String(item.size ?? ""),
    color: String(item.color || "Default"),
    qty: Number(item.qty) || 1,
    price: Number(item.price) || 0,
    mrp: Number(item.mrp ?? item.price) || 0,
    available: typeof item.available === "number" ? item.available : null,
    inStock: typeof item.inStock === "boolean" ? item.inStock : true,
    exceedsStock: Boolean(item.exceedsStock),
    unavailable: Boolean(item.unavailable),
  }));
}

function resolveVariantForAdd(product, size) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  if (variants.length === 0) return null;
  const match = variants.find((v) => String(v.size) === String(size));
  return match || variants[0];
}

function toast(message, type = "success") {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("vardhman-toast", { detail: { message, type } }));
  }
}

export function CartProvider({ children }) {
  const mock = isMockMode();
  const { isSignedIn, isHydrated } = useAuth();
  const [cart, setCart] = useState([]);
  const syncedUserRef = useRef(false);

  // Hydrate cart (guest from localStorage; signed-in merges local -> server once)
  useEffect(() => {
    if (!isHydrated) return;
    const localItems = readLocalCart();

    if (mock || !isSignedIn) {
      syncedUserRef.current = false;
      setCart(localItems);
      return;
    }

    if (syncedUserRef.current) return;
    syncedUserRef.current = true;

    const guestVariantItems = localItems
      .filter((i) => i.variantId && /^[0-9a-f-]{36}$/i.test(i.variantId))
      .map((i) => ({ variantId: i.variantId, qty: Math.max(1, Number(i.qty) || 1) }));

    (async () => {
      const res =
        guestVariantItems.length > 0
          ? await userService.saveCart(guestVariantItems, true)
          : await userService.getCart();
      if (res.success && Array.isArray(res.data?.items)) {
        const mapped = mapServerCartItems(res.data.items);
        setCart(mapped);
        writeLocalCart(mapped);
      } else {
        setCart(localItems);
      }
    })();
  }, [isHydrated, isSignedIn, mock]);

  const persistCart = useCallback(
    async (nextCart) => {
      setCart(nextCart);
      writeLocalCart(nextCart);
      if (!mock && isSignedIn) {
        const payload = nextCart
          .filter((i) => i.variantId && /^[0-9a-f-]{36}$/i.test(i.variantId))
          .map((i) => ({ variantId: i.variantId, qty: Math.max(1, Number(i.qty) || 1) }));
        const res = await userService.saveCart(payload, false);
        if (res.success && Array.isArray(res.data?.items)) {
          const mapped = mapServerCartItems(res.data.items);
          setCart(mapped);
          writeLocalCart(mapped);
        }
      }
    },
    [mock, isSignedIn]
  );

  const addToCart = useCallback(
    (product, size = "30", school = "", addQty = 1) => {
      const variant = resolveVariantForAdd(product, size);
      const effectiveSize = variant ? String(variant.size) : String(size);
      const variantId = variant?.id || product.variantId || null;
      const color = variant?.color || product.color || "Default";
      const price = variant?.price ?? product.price;
      const mrp = variant?.mrp ?? product.mrp ?? price;
      const key = variantId || `${product.id}::${effectiveSize}`;

      setCart((prev) => {
        const existing = prev.find(
          (item) => (item.variantId || `${item.id}::${item.size}`) === key
        );
        const next = existing
          ? prev.map((item) =>
              (item.variantId || `${item.id}::${item.size}`) === key
                ? { ...item, qty: item.qty + addQty }
                : item
            )
          : [
              ...prev,
              {
                id: String(product.id),
                productId: String(product.productId || product.id),
                variantId,
                name: product.name,
                price,
                mrp,
                image: product.image || null,
                size: effectiveSize,
                color,
                school: school || product.schoolName || product.schoolTag || "Universal",
                qty: addQty,
              },
            ];
        persistCart(next);
        return next;
      });
      toast("Added to cart", "success");
    },
    [persistCart]
  );

  const removeFromCart = useCallback(
    (id, size, variantId = null) => {
      const targetKey = variantId || `${id}::${size}`;
      setCart((prev) => {
        const next = prev.filter(
          (item) => (item.variantId || `${item.id}::${item.size}`) !== targetKey
        );
        persistCart(next);
        return next;
      });
      toast("Removed from cart", "info");
    },
    [persistCart]
  );

  const setQty = useCallback(
    (id, size, qty, variantId = null) => {
      const targetKey = variantId || `${id}::${size}`;
      setCart((prev) => {
        const next = prev.map((item) =>
          (item.variantId || `${item.id}::${item.size}`) === targetKey
            ? { ...item, qty: Math.max(1, Number(qty) || 1) }
            : item
        );
        persistCart(next);
        return next;
      });
    },
    [persistCart]
  );

  const clearCart = useCallback(() => {
    persistCart([]);
  }, [persistCart]);

  const reloadCart = useCallback(async () => {
    if (mock || !isSignedIn) return;
    const res = await userService.getCart();
    if (res.success && Array.isArray(res.data?.items)) {
      const mapped = mapServerCartItems(res.data.items);
      setCart(mapped);
      writeLocalCart(mapped);
    }
  }, [mock, isSignedIn]);

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalMrp = cart.reduce((sum, item) => sum + (item.mrp || item.price) * item.qty, 0);
  const savings = Math.max(0, totalMrp - subtotal);

  const value = useMemo(
    () => ({
      cart,
      addToCart,
      removeFromCart,
      setQty,
      clearCart,
      reloadCart,
      totalItems,
      subtotal,
      totalMrp,
      savings,
    }),
    [cart, addToCart, removeFromCart, setQty, clearCart, reloadCart, totalItems, subtotal, totalMrp, savings]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
