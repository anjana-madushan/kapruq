'use client';

import { useEffect, useState } from 'react';
import { Clock, CreditCard, Receipt } from 'lucide-react';
import type { OrderSummary } from '@/types/chat';

interface OrderCardProps {
  order: OrderSummary;
}

function formatMoney(currency: string, amount: number): string {
  return `${currency} ${amount.toLocaleString()}`;
}

/** Formats a duration as m:ss, or h:mm:ss when an hour or more remains. */
function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = String(totalSeconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

export default function OrderCard({ order }: OrderCardProps) {
  const expiresAtMs = Date.parse(order.expiresAt);
  const [now, setNow] = useState(() => Date.now());
  const remainingMs = expiresAtMs - now;
  const isExpired = remainingMs <= 0;

  // Tick once a second until the link expires, then stop.
  useEffect(() => {
    if (isExpired) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isExpired]);

  const rows: Array<[label: string, amount: number]> = [
    ['Items', order.itemsTotal],
    ['Delivery', order.deliveryFee],
    ...(order.addonsTotal > 0 ? [['Add-ons', order.addonsTotal] as [string, number]] : []),
  ];

  return (
    <div className="w-72 max-w-full rounded-2xl border border-emerald-200 bg-white p-4 text-sm shadow-sm dark:border-emerald-900 dark:bg-zinc-900">
      <div className="mb-3 flex items-center gap-2">
        <Receipt className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span className="font-semibold text-zinc-800 dark:text-zinc-100">Order ready</span>
        <span className="ml-auto truncate text-xs text-zinc-400">Ref {order.orderRef}</span>
      </div>

      <dl className="space-y-1 text-zinc-600 dark:text-zinc-300">
        {rows.map(([label, amount]) => (
          <div key={label} className="flex justify-between">
            <dt>{label}</dt>
            <dd>{formatMoney(order.currency, amount)}</dd>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t border-zinc-200 pt-2 font-semibold text-zinc-800 dark:border-zinc-700 dark:text-zinc-100">
          <dt>Total</dt>
          <dd>{formatMoney(order.currency, order.grandTotal)}</dd>
        </div>
      </dl>

      {isExpired ? (
        <p className="mt-4 rounded-xl bg-zinc-100 px-3 py-2.5 text-center text-xs text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
          Payment link expired — ask KapruQ to create a new one.
        </p>
      ) : (
        <div className="mt-4 flex items-center gap-3">
          <a
            href={order.checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <CreditCard className="h-4 w-4" />
            Pay now
          </a>
          <span
            className="flex items-center gap-1 text-xs tabular-nums text-zinc-500 dark:text-zinc-400"
            aria-label={`Payment link expires in ${formatRemaining(remainingMs)}`}
          >
            <Clock className="h-3.5 w-3.5" />
            {formatRemaining(remainingMs)}
          </span>
        </div>
      )}
    </div>
  );
}
