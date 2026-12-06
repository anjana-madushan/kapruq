'use client';

import { CATEGORIES } from '@/lib/categories';

interface CategoryCardsProps {
  onSelect: (query: string) => void;
  disabled?: boolean;
}

/** Category entry points on the empty-chat welcome screen. */
export default function CategoryCards({ onSelect, disabled }: CategoryCardsProps) {
  return (
    <div className="grid w-full max-w-xl grid-cols-2 gap-3 sm:grid-cols-3">
      {CATEGORIES.map(({ category, label, description, query, icon: Icon }) => (
        <button
          key={category}
          onClick={() => onSelect(query)}
          disabled={disabled}
          className="group flex flex-col items-start gap-2 rounded-2xl border border-zinc-200 bg-white p-3 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:pointer-events-none disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-emerald-700"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-colors group-hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-400 dark:group-hover:bg-emerald-900">
            <Icon className="h-4.5 w-4.5" aria-hidden />
          </span>
          <span>
            <span className="block text-sm font-semibold text-zinc-800 dark:text-zinc-100">
              {label}
            </span>
            <span className="block text-xs leading-snug text-zinc-500 dark:text-zinc-400">
              {description}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
