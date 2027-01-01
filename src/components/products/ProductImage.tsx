'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ShoppingBag } from 'lucide-react';
import { CATEGORIES } from '@/lib/categories';
import { isOptimizedImageUrl } from '@/lib/image-hosts';
import type { Product } from '@/types/product';

interface ProductImageProps {
  product: Product;
  /** Rendered width in CSS pixels, so next/image picks the right size. */
  sizes: string;
  className?: string;
  iconClassName?: string;
}

/**
 * Product photo, or a tinted category icon when there's no image or it fails to load.
 * Images from hosts not configured in next.config.ts load directly (`unoptimized`)
 * instead of crashing the page.
 */
export default function ProductImage({ product, sizes, className = '', iconClassName = 'size-10' }: ProductImageProps) {
  // Remembers which URL failed, so a different product in this slot gets a fresh try.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = product.imageUrl;

  if (src && src !== failedSrc) {
    return (
      <div className={`relative overflow-hidden bg-zinc-100 dark:bg-zinc-800 ${className}`}>
        <Image
          src={src}
          alt=""
          fill
          sizes={sizes}
          unoptimized={!isOptimizedImageUrl(src)}
          onError={() => setFailedSrc(src)}
          className="object-cover"
        />
      </div>
    );
  }

  const Icon = CATEGORIES.find((c) => c.category === product.category)?.icon ?? ShoppingBag;
  return (
    <div
      className={`flex items-center justify-center bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300 ${className}`}
    >
      <Icon className={iconClassName} strokeWidth={1.5} aria-hidden />
    </div>
  );
}
