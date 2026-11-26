'use client';

import { Loader2, CreditCard } from 'lucide-react';
import { useShoppingContext } from '@/context/ShoppingContext';

const CHECKOUT_MESSAGE = "I'd like to check out my cart.";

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
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-40"
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <CreditCard className="h-4 w-4" />
      )}
      {`Checkout · LKR ${cart.total.toLocaleString()}`}
    </button>
  );
}
