'use client';

import { CATEGORIES } from '@/lib/categories';

interface CategoryChipsProps {
  onSelect: (query: string) => void;
  disabled?: boolean;
}

/** Compact, horizontally scrollable category shortcuts shown above the input mid-chat. */
export default function CategoryChips({ onSelect, disabled }: CategoryChipsProps) {
  return (
    <nav
      aria-label="Browse categories"
      className="flex gap-2 overflow-x-auto px-3 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {CATEGORIES.map(({ category, label, query, icon: Icon }) => (
        <button
          key={category}
          onClick={() => onSelect(query)}
          disabled={disabled}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-600 transition-colors hover:border-emerald-400 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-40 disabled:hover:border-zinc-200 disabled:hover:text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
        >
          <Icon className="h-3.5 w-3.5" aria-hidden />
          {label}
        </button>
      ))}
    </nav>
  );
}
