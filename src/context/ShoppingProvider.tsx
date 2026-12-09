'use client';

import { useCallback, useState } from 'react';
import { ShoppingContext, type CartToast } from './ShoppingContext';
import { useChat } from '@/hooks/useChat';
import { useCart } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import type { Product } from '@/types/product';

export function ShoppingProvider({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  const sessionId = session?.id ?? '';

  const { cart, addToCart: addItem, removeFromCart, updateQuantity, clearCart } = useCart();
  const {
    messages,
    isLoading,
    agentStatus,
    agentSteps,
    sendMessage,
    retryLastMessage,
    clearMessages,
  } = useChat(sessionId, cart.items);
  const [isCartOpen, setCartOpen] = useState(false);
  const [cartToast, setCartToast] = useState<CartToast | null>(null);

  // Adding from anywhere gives the same feedback: a short "Added to cart" toast.
  const addToCart = useCallback(
    (product: Product) => {
      addItem(product);
      setCartToast({ id: crypto.randomUUID(), productName: product.name });
    },
    [addItem]
  );

  const dismissCartToast = useCallback(() => setCartToast(null), []);

  return (
    <ShoppingContext.Provider
      value={{
        sessionId,
        messages,
        isLoading,
        agentStatus,
        agentSteps,
        sendMessage,
        retryLastMessage,
        // Products live on the messages, so clearing the chat clears them too.
        startNewChat: clearMessages,
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        isCartOpen,
        setCartOpen,
        cartToast,
        dismissCartToast,
      }}
    >
      {children}
    </ShoppingContext.Provider>
  );
}
