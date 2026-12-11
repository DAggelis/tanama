"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartItem } from "@/lib/types";

// Νέο κλειδί: τα καλάθια του παλιού site είχαν άλλη μορφή και δεν μεταφέρονται
const STORAGE_KEY = "tanama_cart_v2";
const MAX_QTY = 99;

const sameLine = (a: { productId: string; variantKey?: string }, productId: string, variantKey?: string) =>
  a.productId === productId && (a.variantKey || "") === (variantKey || "");

interface CartContextValue {
  cart: CartItem[];
  isLoaded: boolean;
  itemCount: number;
  subtotal: number;
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string, variantKey?: string) => void;
  updateQuantity: (productId: string, variantKey: string | undefined, delta: number) => void;
  syncPrices: (updates: { productId: string; variantKey?: string; unitPrice: number }[]) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function readStorage(): CartItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i) => i && typeof i.productId === "string" && Number.isFinite(i.quantity) && i.quantity > 0,
    ) as CartItem[];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Φόρτωση από τον browser μετά το πρώτο render (αποφεύγει σφάλματα hydration)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCart(readStorage());
    setIsLoaded(true);
    localStorage.removeItem("cart"); // παλιό καλάθι
    // Συγχρονισμός όταν αλλάζει το καλάθι σε άλλη καρτέλα
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setCart(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* ιδιωτική περιήγηση / γεμάτος χώρος */
    }
  }, [cart, isLoaded]);

  const addToCart = useCallback((item: CartItem) => {
    const qty = Math.max(1, Math.floor(item.quantity || 1));
    setCart((prev) => {
      const existing = prev.find((i) => sameLine(i, item.productId, item.variantKey));
      if (existing) {
        return prev.map((i) =>
          sameLine(i, item.productId, item.variantKey) ? { ...i, ...item, quantity: Math.min(MAX_QTY, i.quantity + qty) } : i,
        );
      }
      return [...prev, { ...item, quantity: Math.min(MAX_QTY, qty) }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string, variantKey?: string) => {
    setCart((prev) => prev.filter((i) => !sameLine(i, productId, variantKey)));
  }, []);

  const updateQuantity = useCallback((productId: string, variantKey: string | undefined, delta: number) => {
    setCart((prev) =>
      prev.map((i) =>
        sameLine(i, productId, variantKey) ? { ...i, quantity: Math.min(MAX_QTY, Math.max(1, i.quantity + delta)) } : i,
      ),
    );
  }, []);

  // Ενημερώνει τις τιμές εμφάνισης με αυτές που υπολόγισε ο server
  const syncPrices = useCallback((updates: { productId: string; variantKey?: string; unitPrice: number }[]) => {
    setCart((prev) => {
      let changed = false;
      const next = prev.map((i) => {
        const u = updates.find((x) => sameLine(x, i.productId, i.variantKey));
        if (u && u.unitPrice !== i.price) {
          changed = true;
          return { ...i, price: u.unitPrice };
        }
        return i;
      });
      return changed ? next : prev;
    });
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const value = useMemo<CartContextValue>(() => {
    const subtotal = Math.round(cart.reduce((acc, i) => acc + Math.round(Number(i.price || 0) * 100) * i.quantity, 0)) / 100;
    const itemCount = cart.reduce((acc, i) => acc + i.quantity, 0);
    return { cart, isLoaded, itemCount, subtotal, addToCart, removeFromCart, updateQuantity, syncPrices, clearCart };
  }, [cart, isLoaded, addToCart, removeFromCart, updateQuantity, syncPrices, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within a CartProvider");
  return context;
}

// Ανοίγει το συρτάρι του καλαθιού (desktop ή κινητό)
export function openCartDrawer() {
  window.dispatchEvent(new Event("openCartGlobal"));
}
