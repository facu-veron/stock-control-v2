"use client";

import { useState } from "react";
import type { CartItem } from "../types/sales.types";

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);

  function addItem(product: { id: string; name: string; price: number; stock: number }) {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [...prev, { productId: product.id, name: product.name, price: product.price, stock: product.stock, quantity: 1 }];
    });
  }

  function updateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(quantity, i.stock) } : i,
      ),
    );
  }

  function removeItem(productId: string) {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }

  function clear() {
    setItems([]);
  }

  const subtotal = items.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const ivaAmount = subtotal * 0.21;
  const total = subtotal + ivaAmount;
  const itemCount = items.reduce((acc, i) => acc + i.quantity, 0);

  return { items, addItem, updateQuantity, removeItem, clear, subtotal, ivaAmount, total, itemCount };
}
