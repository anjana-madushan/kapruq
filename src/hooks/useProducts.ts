'use client';

import { useState, useCallback } from 'react';
import axios from 'axios';
import type { Product } from '@/types/product';
import type { SearchProductsRequest } from '@/types/api';
import { usePersistentState } from './usePersistentState';

/** Keeps only well-formed products from storage. */
function reviveProducts(stored: unknown): Product[] | undefined {
  if (!Array.isArray(stored)) return undefined;
  return stored.filter(
    (p): p is Product =>
      typeof p?.id === 'string' && typeof p.name === 'string' && typeof p.price === 'number'
  );
}

export function useProducts() {
  const [products, setProducts] = usePersistentState<Product[]>('products', [], {
    revive: reviveProducts,
  });
  const [isSearching, setIsSearching] = useState(false);

  const searchProducts = useCallback(async (params: SearchProductsRequest) => {
    setIsSearching(true);
    try {
      const { data } = await axios.post<{ products: Product[] }>(
        '/api/mcp/search-products',
        params
      );
      setProducts(data.products);
    } finally {
      setIsSearching(false);
    }
  }, [setProducts]);

  const clearProducts = useCallback(() => setProducts([]), [setProducts]);

  return { products, isSearching, setProducts, searchProducts, clearProducts };
}
