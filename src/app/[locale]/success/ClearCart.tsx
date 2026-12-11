"use client";

import { useEffect } from "react";
import { useCart } from "@/context/CartContext";

// Αδειάζει το καλάθι μόλις φορτώσει η σελίδα επιτυχίας
export default function ClearCart() {
  const { clearCart, isLoaded } = useCart();
  useEffect(() => {
    if (isLoaded) clearCart();
  }, [isLoaded, clearCart]);
  return null;
}
