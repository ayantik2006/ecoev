"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/lib/auth/context";

export interface CartItem {
  batteryPackId: {
    _id: string;
    packId: string;
    chemistry: string;
    capacityKwh: number;
    grade: string;
    priceInr: number;
    hubLocation: string;
    imageUrl?: string;
    status: string;
  } | null;
  addedAt: string;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  loading: boolean;
  addItem: (batteryPackId: string) => Promise<void>;
  removeItem: (batteryPackId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { firebaseUser, profile } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!firebaseUser || profile?.role !== "buyer") {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch("/api/cart", { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Failed to load cart");
      const data = await res.json();
      setItems(data.items ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, profile]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function addItem(batteryPackId: string) {
    if (!firebaseUser) throw new Error("Sign in to add items to your cart");
    const token = await firebaseUser.getIdToken();
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ batteryPackId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "Failed to add to cart");
    setItems(data.items ?? []);
  }

  async function removeItem(batteryPackId: string) {
    if (!firebaseUser) return;
    const token = await firebaseUser.getIdToken();
    const res = await fetch(`/api/cart/${batteryPackId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setItems(data.items ?? []);
  }

  return (
    <CartContext.Provider
      value={{ items, count: items.length, loading, addItem, removeItem, refresh }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
