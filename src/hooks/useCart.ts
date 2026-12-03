'use client';

import { useCallback, useMemo } from 'react';
import type { Cart, CartItem } from '@/types/cart';
import type { Product } from '@/types/product';
import { usePersistentState } from './usePersistentState';

function computeCart(items: CartItem[]): Cart {
  const total = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  return { items, total, itemCount };
}

/** Keeps only well-formed cart lines from storage. */
function reviveCartItems(stored: unknown): CartItem[] | undefined {
  if (!Array.isArray(stored)) return undefined;
  return stored.filter(
    (i): i is CartItem =>
      typeof i?.product?.id === 'string' &&
      typeof i.product.price === 'number' &&
      Number.isInteger(i.quantity) &&
      i.quantity > 0
  );
}

export function useCart() {
  // Only the items are stored; totals are always derived, so they can't drift.
  const [items, setItems] = usePersistentState<CartItem[]>('cart', [], {
    revive: reviveCartItems,
  });
  const cart = useMemo(() => computeCart(items), [items]);

  const addToCart = useCallback((product: Product) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      return existing
        ? prev.map((i) => (i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i))
        : [...prev, { product, quantity: 1 }];
    });
  }, [setItems]);

  const removeFromCart = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }, [setItems]);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.product.id !== productId)
        : prev.map((i) => (i.product.id === productId ? { ...i, quantity } : i))
    );
  }, [setItems]);

  const clearCart = useCallback(() => setItems([]), [setItems]);

  return { cart, addToCart, removeFromCart, updateQuantity, clearCart };
}
