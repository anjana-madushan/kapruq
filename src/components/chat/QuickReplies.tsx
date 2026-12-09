'use client';

import { ShoppingCart, Tag, Truck } from 'lucide-react';
import { CHECKOUT_MESSAGE } from '@/components/cart/CheckoutButton';
import type { Message } from '@/types/chat';
import CategoryChips from './CategoryChips';

interface QuickRepliesProps {
  lastMessage: Message | undefined;
  cartCount: number;
  onSelect: (message: string) => void;
  disabled: boolean;
}

const chip =
  'focus-ring inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 text-[13px] text-zinc-700 hover:border-emerald-300 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-700';

/**
 * Suggestions above the input, chosen by the app (not the model) from what just happened:
 * follow-ups after products, nothing while an order summary awaits its buttons, and the
 * category shortcuts otherwise.
 */
export default function QuickReplies({ lastMessage, cartCount, onSelect, disabled }: QuickRepliesProps) {
  const isReply = lastMessage?.role === 'assistant' && !lastMessage.error;

  // The confirmation card has its own "Yes, place order" / "Edit details" buttons.
  if (isReply && lastMessage.confirmation && !lastMessage.order) return null;

  if (isReply && lastMessage.products?.length) {
    const replies = [
      { label: 'Cheaper options', message: 'Show me cheaper options.', icon: Tag },
      { label: 'Deliver tomorrow?', message: 'Can these be delivered tomorrow?', icon: Truck },
      ...(cartCount > 0
        ? [{ label: 'Check out my cart', message: CHECKOUT_MESSAGE, icon: ShoppingCart }]
        : []),
    ];

    return (
      <nav aria-label="Suggested replies" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {replies.map(({ label, message, icon: Icon }) => (
          <button key={label} onClick={() => onSelect(message)} disabled={disabled} className={chip}>
            <Icon className="size-[15px] text-emerald-600 dark:text-emerald-400" aria-hidden />
            {label}
          </button>
        ))}
      </nav>
    );
  }

  return <CategoryChips onSelect={onSelect} disabled={disabled} />;
}
