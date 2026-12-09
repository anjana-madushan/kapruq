'use client';

import { useEffect, useState } from 'react';
import { Check, Clock, ExternalLink, Lock } from 'lucide-react';
import type { OrderSummary } from '@/types/chat';

interface OrderCardProps {
  order: OrderSummary;
}

/** Kapruka payment links are valid for 60 minutes; the progress bar counts down over that. */
const LINK_LIFETIME_MS = 60 * 60_000;
/** Under 5 minutes left, the countdown turns red. */
const URGENT_MS = 5 * 60_000;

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
  const progress = Math.max(0, Math.min(100, (remainingMs / LINK_LIFETIME_MS) * 100));
  const isUrgent = !isExpired && remainingMs < URGENT_MS;

  return (
    <section
      aria-label={`Order ${order.orderRef}`}
      className="w-full max-w-sm overflow-hidden rounded-2xl border border-emerald-200 bg-white text-sm shadow-sm dark:border-emerald-900/60 dark:bg-zinc-900"
    >
      <div className="flex items-center gap-3 bg-emerald-50 px-4 py-3.5 dark:bg-emerald-500/10">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Check className="size-5" strokeWidth={3} aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="font-semibold text-emerald-900 dark:text-emerald-100">Order ready</h3>
          <p className="truncate text-xs text-emerald-800 dark:text-emerald-300">Ref {order.orderRef}</p>
        </div>
      </div>

      <div className="px-4 pt-3">
        <dl className="space-y-1 text-zinc-600 dark:text-zinc-400">
          {rows.map(([label, amount]) => (
            <div key={label} className="flex justify-between">
              <dt>{label}</dt>
              <dd className="tabular-nums">{formatMoney(order.currency, amount)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-2 flex items-baseline justify-between border-t border-dashed border-zinc-200 pt-2.5 dark:border-zinc-700">
          <span className="font-semibold text-zinc-800 dark:text-zinc-100">Total</span>
          <span className="text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
            {formatMoney(order.currency, order.grandTotal)}
          </span>
        </div>
      </div>

      <div className="p-4">
        {isExpired ? (
          <p
            role="status"
            className="rounded-xl bg-zinc-100 px-3 py-2.5 text-[13px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
          >
            Payment link expired — ask KapruQ to create a new one.
          </p>
        ) : (
          <>
            <a
              href={order.checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring flex h-12 items-center justify-center gap-2 rounded-full bg-emerald-700 text-base font-semibold text-white hover:bg-emerald-800"
            >
              <Lock className="size-4" aria-hidden />
              Pay now
              <ExternalLink className="size-[15px]" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>

            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 ${
                  isUrgent ? 'font-medium text-red-700 dark:text-red-300' : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Clock className="size-[13px]" aria-hidden />
                Link expires in <span className="tabular-nums">{formatRemaining(remainingMs)}</span>
              </span>
              <span className="text-zinc-600 dark:text-zinc-400">Pay securely on Kapruka</span>
            </div>

            <div
              role="progressbar"
              aria-label="Time left on payment link"
              aria-valuemin={0}
              aria-valuemax={60}
              aria-valuenow={Math.ceil(remainingMs / 60_000)}
              aria-valuetext={`${Math.ceil(remainingMs / 60_000)} minutes left`}
              className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
            >
              <div
                className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${
                  isUrgent ? 'bg-red-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
