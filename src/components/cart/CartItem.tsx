'use client';

import { Minus, Plus, Trash2 } from 'lucide-react';
import { useShoppingContext } from '@/context/ShoppingContext';
import ProductImage from '@/components/products/ProductImage';
import type { CartItem as CartItemType } from '@/types/cart';

interface CartItemProps {
  item: CartItemType;
}

/** Touch-friendly icon button (40px, the minimum comfortable tap target). */
const iconButton =
  'focus-ring flex size-10 items-center justify-center rounded-full text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800';

export default function CartItem({ item }: CartItemProps) {
  const { updateQuantity, removeFromCart } = useShoppingContext();
  const { product, quantity } = item;

  return (
    <li className="flex gap-3 py-3">
      <ProductImage product={product} sizes="56px" className="size-14 shrink-0 rounded-xl" iconClassName="size-6" />

      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-[13px] font-medium leading-5 text-zinc-900 dark:text-zinc-100">
          {product.name}
        </p>
        <p className="text-[13px] font-semibold text-emerald-700 dark:text-emerald-400">
          LKR {(product.price * quantity).toLocaleString()}
        </p>

        <div className="mt-1 flex items-center justify-between">
          <div className="flex items-center rounded-full border border-zinc-200 dark:border-zinc-700">
            <button
              onClick={() => updateQuantity(product.id, quantity - 1)}
              className={iconButton}
              aria-label={`Decrease quantity of ${product.name}`}
            >
              <Minus className="size-[15px]" aria-hidden />
            </button>
            <span className="w-7 text-center text-sm tabular-nums text-zinc-900 dark:text-zinc-100" aria-live="polite">
              <span className="sr-only">Quantity </span>
              {quantity}
            </span>
            <button
              onClick={() => updateQuantity(product.id, quantity + 1)}
              disabled={quantity >= 99}
              className={`${iconButton} disabled:opacity-40`}
              aria-label={`Increase quantity of ${product.name}`}
            >
              <Plus className="size-[15px]" aria-hidden />
            </button>
          </div>

          <button
            onClick={() => removeFromCart(product.id)}
            aria-label={`Remove ${product.name}`}
            className="focus-ring flex size-10 items-center justify-center rounded-full text-zinc-500 hover:bg-red-50 hover:text-red-700 dark:text-zinc-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
          >
            <Trash2 className="size-[17px]" aria-hidden />
          </button>
        </div>
      </div>
    </li>
  );
}
