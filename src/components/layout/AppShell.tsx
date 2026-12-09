'use client';

import TopBar from './TopBar';
import OfflineBanner from './OfflineBanner';
import ChatPanel from '@/components/chat/ChatPanel';
import CartPanel from '@/components/cart/CartPanel';
import CartToast from '@/components/cart/CartToast';

export default function AppShell() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white dark:bg-zinc-950">
      <TopBar />
      <OfflineBanner />

      {/* Products now appear inside the conversation, under the reply that found them. */}
      <main className="flex min-h-0 flex-1 flex-col">
        <ChatPanel />
      </main>

      <CartToast />
      <CartPanel />
    </div>
  );
}
