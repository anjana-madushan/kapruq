import Image from 'next/image';
import { ShoppingBag } from 'lucide-react';
import { CATEGORIES } from '@/lib/categories';
import type { Product } from '@/types/product';

interface ProductImageProps {
  product: Product;
  /** Rendered width in CSS pixels, so next/image picks the right size. */
  sizes: string;
  className?: string;
  iconClassName?: string;
}

/** Product photo, or a tinted category icon when Kapruka returned no image. */
export default function ProductImage({ product, sizes, className = '', iconClassName = 'size-10' }: ProductImageProps) {
  if (product.imageUrl) {
    return (
      <div className={`relative overflow-hidden bg-zinc-100 dark:bg-zinc-800 ${className}`}>
        <Image src={product.imageUrl} alt="" fill sizes={sizes} className="object-cover" />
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
