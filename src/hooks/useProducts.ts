'use client';

import { useCallback } from 'react';
import type { Product } from '@/types/product';
import { usePersistentState } from './usePersistentState';

/** Keeps only well-formed products from storage. */
function reviveProducts(stored: unknown): Product[] | undefined {
  if (!Array.isArray(stored)) return undefined;
  return stored.filter(
    (p): p is Product =>
      typeof p?.id === 'string' && typeof p.name === 'string' && typeof p.price === 'number'
  );
}

/** Products shown in the strip. Filled by the agent's search results (via useChat). */
export function useProducts() {
  const [products, setProducts] = usePersistentState<Product[]>('products', [], {
    revive: reviveProducts,
  });

  const clearProducts = useCallback(() => setProducts([]), [setProducts]);

  return { products, setProducts, clearProducts };
}
