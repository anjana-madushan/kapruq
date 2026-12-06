'use client';

import TopBar from './TopBar';
import ChatPanel from '@/components/chat/ChatPanel';
import ProductStrip from '@/components/products/ProductStrip';
import CartPanel from '@/components/cart/CartPanel';

export default function AppShell() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white dark:bg-zinc-950">
      <TopBar />

      <main className="flex flex-1 flex-col overflow-hidden">
        <ChatPanel />
        <ProductStrip />
      </main>

      <CartPanel />
    </div>
  );
}
