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
      className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-2"
    >
      {CATEGORIES.map(({ category, label, query, icon: Icon }) => (
        <button
          key={category}
          onClick={() => onSelect(query)}
          disabled={disabled}
          className="focus-ring inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 text-[13px] text-zinc-700 hover:border-emerald-300 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-700"
        >
          <Icon className="size-[15px] text-emerald-600 dark:text-emerald-400" aria-hidden />
          {label}
        </button>
      ))}
    </nav>
  );
}
