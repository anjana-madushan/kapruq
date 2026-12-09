'use client';

import Image from 'next/image';
import { ShoppingCart, SquarePen } from 'lucide-react';
import { useShoppingContext } from '@/context/ShoppingContext';

export default function TopBar() {
  const { cart, setCartOpen, isCartOpen, messages, isLoading, agentStatus, startNewChat } =
    useShoppingContext();
  const isBusy = isLoading || agentStatus !== null;
  const count = cart.itemCount;

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 bg-white/90 px-3 backdrop-blur sm:px-4 dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="flex min-w-0 items-center gap-2.5">
        {/* Decorative: the "KapruQ" text next to it already names the app. */}
        <Image
          src="/android-chrome-192x192.png"
          alt=""
          width={32}
          height={32}
          priority
          className="size-8 rounded-lg"
        />
        <div className="min-w-0 leading-tight">
          <p className="text-base font-semibold text-zinc-900 dark:text-zinc-50">KapruQ</p>
          <p className="hidden truncate text-xs text-zinc-500 sm:block dark:text-zinc-400">
            Your Sri Lankan shopping concierge
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={startNewChat}
          disabled={messages.length === 0 || isBusy}
          className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-200 px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          aria-label="Start a new chat (your cart is kept)"
          title="Start a new chat (your cart is kept)"
        >
          <SquarePen className="size-4" aria-hidden />
          <span className="hidden sm:inline">New chat</span>
        </button>

        <button
          onClick={() => setCartOpen(!isCartOpen)}
          className="focus-ring relative inline-flex size-10 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          aria-label={`Open cart, ${count} item${count === 1 ? '' : 's'}`}
        >
          <ShoppingCart className="size-5" aria-hidden />
          {count > 0 && (
            // key={count} remounts the badge whenever the count changes, replaying the bump.
            <span
              key={count}
              className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 animate-bump items-center justify-center rounded-full bg-emerald-600 px-1 text-[11px] font-semibold text-white ring-2 ring-white dark:ring-zinc-950"
            >
              {count > 9 ? '9+' : count}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
