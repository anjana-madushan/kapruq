'use client';

import { useEffect, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import type { Product } from '@/types/product';
import ProductImage from './ProductImage';

/** How long the button shows "Added" before going back to "Add". */
const ADDED_FEEDBACK_MS = 1600;

interface ProductCardProps {
  product: Product;
  onAdd: (product: Product) => void;
  /** Asks the agent for in-stock alternatives (out-of-stock products only). */
  onFindSimilar: (product: Product) => void;
  /** True while the agent is working: asking it something new isn't possible then. */
  isBusy: boolean;
}

export default function ProductCard({ product, onAdd, onFindSimilar, isBusy }: ProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);

  // Revert "Added ✓" after a moment; the cleanup cancels the timer on unmount or re-add.
  useEffect(() => {
    if (!justAdded) return;
    const id = setTimeout(() => setJustAdded(false), ADDED_FEEDBACK_MS);
    return () => clearTimeout(id);
  }, [justAdded]);

  const handleAdd = () => {
    onAdd(product);
    setJustAdded(true);
  };

  const outOfStock = !product.inStock;
  const button = 'focus-ring mt-2.5 inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-sm';

  return (
    <article
      aria-label={product.name}
      className="flex w-[168px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white sm:w-[184px] dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="relative">
        <ProductImage product={product} sizes="184px" className="h-[124px] w-full" />
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60 dark:bg-zinc-950/60">
            <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
              Out of stock
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 min-h-10 text-[13px] font-medium leading-5 text-zinc-900 dark:text-zinc-100">
          {product.name}
        </h3>
        {product.description && (
          <p className="mt-0.5 line-clamp-1 text-xs text-zinc-600 dark:text-zinc-400">
            {product.description}
          </p>
        )}
        <p className="mt-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
          LKR {product.price.toLocaleString()}
        </p>

        {/* mt-auto keeps the buttons aligned along the bottom of every card. */}
        <div className="mt-auto">
          {outOfStock ? (
            <button
              onClick={() => onFindSimilar(product)}
              disabled={isBusy}
              className={`${button} w-full border border-zinc-300 font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800`}
            >
              <Search className="size-[15px]" aria-hidden />
              See similar
            </button>
          ) : justAdded ? (
            <button
              onClick={handleAdd}
              aria-label={`Added ${product.name} to cart. Add another`}
              className={`${button} w-full bg-emerald-50 font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200`}
            >
              <Check className="size-4" aria-hidden />
              Added
            </button>
          ) : (
            <button
              onClick={handleAdd}
              aria-label={`Add ${product.name} to cart`}
              className={`${button} w-full bg-emerald-700 font-semibold text-white hover:bg-emerald-800`}
            >
              <Plus className="size-4" aria-hidden />
              Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
