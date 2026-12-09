'use client';

import { CalendarDays, ClipboardCheck, Gift, MapPin, Pencil, User } from 'lucide-react';
import { useShoppingContext } from '@/context/ShoppingContext';
import {
  CONFIRM_ORDER_MESSAGE,
  EDIT_ORDER_MESSAGE,
  formatDeliveryDate,
} from '@/lib/order-confirmation';
import type { OrderConfirmation } from '@/types/chat';

interface OrderConfirmCardProps {
  confirmation: OrderConfirmation;
  /**
   * Only the latest summary, while the agent is idle, can be confirmed. Older cards (and
   * cards restored after a refresh that were already answered) are read-only.
   */
  actionable: boolean;
}

function money(currency: string, amount: number): string {
  return `${currency} ${amount.toLocaleString()}`;
}

function Detail({ icon: Icon, label, children }: { icon: typeof User; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-zinc-500 dark:text-zinc-400">{label}</dt>
        <dd className="break-words text-zinc-900 dark:text-zinc-100">{children}</dd>
      </div>
    </div>
  );
}

/** The order summary the user confirms before the agent creates the order. */
export default function OrderConfirmCard({ confirmation: c, actionable }: OrderConfirmCardProps) {
  const { sendMessage } = useShoppingContext();

  return (
    <section
      aria-label="Order summary"
      className="w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white text-sm sm:max-w-md dark:border-zinc-800 dark:bg-zinc-900"
    >
      <header className="flex items-center gap-2.5 border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
        <span className="flex size-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          <ClipboardCheck className="size-[17px]" aria-hidden />
        </span>
        <div>
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Please confirm your order</h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Nothing is ordered until you confirm.</p>
        </div>
      </header>

      <ul className="space-y-2 px-4 py-3">
        {c.items.map((item) => (
          <li key={item.productId} className="flex justify-between gap-3">
            <div className="min-w-0">
              <p className="text-zinc-900 dark:text-zinc-100">
                <span className="tabular-nums text-zinc-500 dark:text-zinc-400">{item.quantity}×</span> {item.name}
              </p>
              {item.icingText && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400">Icing: “{item.icingText}”</p>
              )}
            </div>
            <span className="shrink-0 tabular-nums text-zinc-900 dark:text-zinc-100">
              {money(c.currency, item.lineTotal)}
            </span>
          </li>
        ))}
      </ul>

      <dl className="space-y-2.5 border-t border-zinc-100 px-4 py-3 dark:border-zinc-800">
        <Detail icon={User} label="Recipient">
          {c.recipient.name} · {c.recipient.phone}
        </Detail>
        <Detail icon={MapPin} label="Address">
          {c.delivery.address}, {c.delivery.city}
          {c.delivery.instructions && (
            <span className="block text-xs text-zinc-600 dark:text-zinc-400">{c.delivery.instructions}</span>
          )}
        </Detail>
        <Detail icon={CalendarDays} label="Delivery date">
          {formatDeliveryDate(c.delivery.date)}
        </Detail>
        <Detail icon={Gift} label="From">
          {c.sender.name}
          {c.sender.anonymous && ' (sent anonymously)'}
          {c.giftMessage && (
            <span className="block text-xs italic text-zinc-600 dark:text-zinc-400">“{c.giftMessage}”</span>
          )}
        </Detail>
      </dl>

      <dl className="space-y-1 border-t border-zinc-100 bg-zinc-50 px-4 py-3 tabular-nums dark:border-zinc-800 dark:bg-zinc-950/40">
        <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
          <dt>Items</dt>
          <dd>{money(c.currency, c.itemsTotal)}</dd>
        </div>
        <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
          <dt>Delivery</dt>
          <dd>{money(c.currency, c.deliveryFee)}</dd>
        </div>
        <div className="flex justify-between pt-1 text-base font-semibold text-zinc-900 dark:text-zinc-50">
          <dt>Total</dt>
          <dd>{money(c.currency, c.grandTotal)}</dd>
        </div>
      </dl>

      {actionable && (
        <div className="flex flex-col gap-2 border-t border-zinc-100 p-3 sm:flex-row dark:border-zinc-800">
          <button
            onClick={() => void sendMessage(CONFIRM_ORDER_MESSAGE)}
            className="focus-ring inline-flex h-12 flex-1 items-center justify-center rounded-full bg-emerald-700 font-semibold text-white hover:bg-emerald-800"
          >
            Yes, place order
          </button>
          <button
            onClick={() => void sendMessage(EDIT_ORDER_MESSAGE)}
            className="focus-ring inline-flex h-12 items-center justify-center gap-1.5 rounded-full border border-zinc-300 px-5 font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Pencil className="size-4" aria-hidden />
            Edit details
          </button>
        </div>
      )}
    </section>
  );
}
