'use client';

import { Loader2, CreditCard } from 'lucide-react';
import { useShoppingContext } from '@/context/ShoppingContext';

export const CHECKOUT_MESSAGE = "I'd like to check out my cart.";

export default function CheckoutButton() {
  const { cart, isLoading, sendMessage, setCartOpen } = useShoppingContext();
  const isDisabled = cart.itemCount === 0 || isLoading;

  // Checkout is conversational: hand off to the agent, which collects delivery
  // details, confirms them, and returns a payment link in the chat.
  const handleCheckout = () => {
    if (isDisabled) return;
    setCartOpen(false);
    void sendMessage(CHECKOUT_MESSAGE);
  };

  return (
    <button
      onClick={handleCheckout}
      disabled={isDisabled}
      className="focus-ring flex h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-700 font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50"
    >
      {isLoading ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : (
        <CreditCard className="size-4" aria-hidden />
      )}
      {`Checkout · LKR ${cart.total.toLocaleString()}`}
    </button>
  );
}
