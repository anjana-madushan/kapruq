'use client';

import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useShoppingContext } from '@/context/ShoppingContext';
import type { Product } from '@/types/product';
import ProductCard from './ProductCard';

/** Roughly two cards per arrow click. */
const SCROLL_STEP_PX = 380;

interface ProductCarouselProps {
  products: Product[];
}

/**
 * The products a reply found, as a swipeable row under that message. Arrows are a
 * desktop convenience; touch and trackpad users just scroll sideways.
 */
export default function ProductCarousel({ products }: ProductCarouselProps) {
  const { addToCart, sendMessage, isLoading } = useShoppingContext();
  const rowRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 1 | -1) =>
    rowRef.current?.scrollBy({ left: direction * SCROLL_STEP_PX, behavior: 'smooth' });

  const findSimilar = (product: Product) => {
    void sendMessage(`Show me alternatives to the ${product.name}`);
  };

  const showArrows = products.length > 3;
  const arrow =
    'focus-ring absolute top-[62px] z-10 hidden size-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-sm hover:bg-zinc-50 sm:flex dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200';

  return (
    <div role="region" aria-label={`${products.length} products`} className="relative w-full">
      {showArrows && (
        <button onClick={() => scroll(-1)} aria-label="Previous products" className={`${arrow} -left-4`}>
          <ChevronLeft className="size-[18px]" aria-hidden />
        </button>
      )}

      <div
        ref={rowRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth pb-1 pr-4"
      >
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onAdd={addToCart}
            onFindSimilar={findSimilar}
            isBusy={isLoading}
          />
        ))}
      </div>

      {showArrows && (
        <button onClick={() => scroll(1)} aria-label="More products" className={`${arrow} -right-2`}>
          <ChevronRight className="size-[18px]" aria-hidden />
        </button>
      )}
    </div>
  );
}
