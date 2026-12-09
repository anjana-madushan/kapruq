'use client';

import { useEffect } from 'react';
import { CircleCheck } from 'lucide-react';
import { useShoppingContext } from '@/context/ShoppingContext';

const TOAST_MS = 3000;

/** "Added to cart · View cart" confirmation that floats above the composer. */
export default function CartToast() {
  const { cartToast, dismissCartToast, isCartOpen, setCartOpen } = useShoppingContext();

  // Each add has a new id, so the timer restarts and the newest toast gets its full time.
  useEffect(() => {
    if (!cartToast) return;
    const id = setTimeout(dismissCartToast, TOAST_MS);
    return () => clearTimeout(id);
  }, [cartToast, dismissCartToast]);

  // Not needed while the cart itself is open.
  const toast = isCartOpen ? null : cartToast;

  return (
    // The live region stays mounted so screen readers announce each new toast.
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-32 z-30 flex justify-center px-4"
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex animate-msg-in items-center gap-3 rounded-full bg-zinc-900 py-2 pl-4 pr-2 text-sm text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900"
        >
          <CircleCheck className="size-[17px] text-emerald-400 dark:text-emerald-600" aria-hidden />
          <span>
            Added to cart<span className="sr-only">: {toast.productName}</span>
          </span>
          <span aria-hidden className="opacity-50">
            ·
          </span>
          <button
            onClick={() => {
              dismissCartToast();
              setCartOpen(true);
            }}
            className="focus-ring h-8 rounded-full px-2.5 font-semibold text-emerald-300 hover:bg-white/10 dark:text-emerald-700 dark:hover:bg-zinc-900/10"
          >
            View cart
          </button>
        </div>
      )}
    </div>
  );
}
