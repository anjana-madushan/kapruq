'use client';

import { useCallback, useState } from 'react';
import { ShoppingContext } from './ShoppingContext';
import { useChat } from '@/hooks/useChat';
import { useCart } from '@/hooks/useCart';
import { useProducts } from '@/hooks/useProducts';
import { useSession } from '@/hooks/useSession';

export function ShoppingProvider({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  const sessionId = session?.id ?? '';

  const { products, isSearching, setProducts, clearProducts } = useProducts();
  const { cart, addToCart, removeFromCart, updateQuantity, clearCart } = useCart();
  const { messages, isLoading, agentStatus, sendMessage, retryLastMessage, clearMessages } = useChat(
    sessionId,
    setProducts,
    cart.items
  );
  const [isCartOpen, setCartOpen] = useState(false);

  const startNewChat = useCallback(() => {
    clearMessages();
    clearProducts();
  }, [clearMessages, clearProducts]);

  return (
    <ShoppingContext.Provider
      value={{
        sessionId,
        messages,
        isLoading,
        agentStatus,
        sendMessage,
        retryLastMessage,
        startNewChat,
        products,
        isSearching,
        setProducts,
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        isCartOpen,
        setCartOpen,
      }}
    >
      {children}
    </ShoppingContext.Provider>
  );
}
