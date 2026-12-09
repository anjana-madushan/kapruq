'use client';

import { CATEGORIES } from '@/lib/categories';

interface CategoryCardsProps {
  onSelect: (query: string) => void;
  disabled?: boolean;
}

/** Category entry points on the empty-chat welcome screen. */
export default function CategoryCards({ onSelect, disabled }: CategoryCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {CATEGORIES.map(({ category, label, description, query, icon: Icon }) => (
        <button
          key={category}
          onClick={() => onSelect(query)}
          disabled={disabled}
          className="focus-ring flex items-start gap-3 rounded-2xl border border-zinc-200 bg-white p-3.5 text-left transition hover:border-emerald-300 hover:shadow-sm disabled:pointer-events-none disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-emerald-700"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            <Icon className="size-5" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-zinc-800 dark:text-zinc-100">
              {label}
            </span>
            <span className="block text-xs leading-snug text-zinc-600 dark:text-zinc-400">
              {description}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
