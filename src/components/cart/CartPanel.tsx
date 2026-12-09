'use client';

import { useEffect, useRef } from 'react';
import { ShoppingCart, X } from 'lucide-react';
import { useShoppingContext } from '@/context/ShoppingContext';
import CartItem from './CartItem';
import CheckoutButton from './CheckoutButton';

/**
 * The cart: a bottom sheet on phones, a panel from the right on wider screens.
 * It stays mounted so it can slide in and out; when closed it is `inert` (not focusable,
 * hidden from screen readers) and `invisible`.
 */
export default function CartPanel() {
  const { cart, isCartOpen, setCartOpen, clearCart } = useShoppingContext();
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  // Opening moves focus into the cart; closing returns it to where it was (e.g. the cart button).
  useEffect(() => {
    if (isCartOpen) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      closeRef.current?.focus();
    } else if (returnFocusRef.current) {
      returnFocusRef.current.focus({ preventScroll: true });
      returnFocusRef.current = null;
    }
  }, [isCartOpen]);

  const close = () => setCartOpen(false);
  const count = cart.itemCount;

  return (
    <div
      className={`fixed inset-0 z-40 ${isCartOpen ? '' : 'pointer-events-none'}`}
      onKeyDown={(e) => e.key === 'Escape' && close()}
    >
      <div
        onClick={close}
        aria-hidden
        className={`absolute inset-0 bg-zinc-950/40 backdrop-blur-sm transition-opacity duration-300 ${
          isCartOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
        inert={!isCartOpen}
        className={`absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-white shadow-2xl transition-[translate,visibility] duration-300 ease-out sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[380px] sm:rounded-none sm:border-l sm:border-zinc-200 dark:bg-zinc-950 sm:dark:border-zinc-800 ${
          isCartOpen
            ? 'visible translate-y-0 sm:translate-x-0'
            : 'invisible translate-y-full sm:translate-x-full sm:translate-y-0'
        }`}
      >
        {/* Grab handle: signals a bottom sheet on phones. */}
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-zinc-300 sm:hidden dark:bg-zinc-700" aria-hidden />

        <header className="flex items-center justify-between px-4 py-3">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Cart ({count})</h2>
          <div className="flex items-center gap-1">
            {count > 0 && (
              <button
                onClick={clearCart}
                className="focus-ring h-10 rounded-full px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-red-700 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-red-300"
              >
                Clear
              </button>
            )}
            <button
              ref={closeRef}
              onClick={close}
              aria-label="Close cart"
              className="focus-ring flex size-10 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </header>

        {count === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="mb-3 flex size-14 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              <ShoppingCart className="size-6" aria-hidden />
            </span>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">Your cart is empty.</p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Ask KapruQ to find something for you.
            </p>
          </div>
        ) : (
          <>
            <ul className="min-h-0 flex-1 divide-y divide-zinc-100 overflow-y-auto px-4 dark:divide-zinc-800">
              {cart.items.map((item) => (
                <CartItem key={item.product.id} item={item} />
              ))}
            </ul>

            <footer className="border-t border-zinc-200 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 dark:border-zinc-800">
              <div className="mb-0.5 flex items-baseline justify-between">
                <span className="text-sm text-zinc-600 dark:text-zinc-400">Total</span>
                <span className="text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
                  LKR {cart.total.toLocaleString()}
                </span>
              </div>
              <p className="mb-3 text-xs text-zinc-600 dark:text-zinc-400">Delivery is added at checkout.</p>
              <CheckoutButton />
            </footer>
          </>
        )}
      </section>
    </div>
  );
}
