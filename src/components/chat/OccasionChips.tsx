'use client';

import { OCCASIONS } from '@/lib/categories';

interface OccasionChipsProps {
  onSelect: (query: string) => void;
  disabled?: boolean;
}

/** "Shopping for an occasion?" shortcuts on the welcome screen. */
export default function OccasionChips({ onSelect, disabled }: OccasionChipsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {OCCASIONS.map(({ id, label, query, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onSelect(query)}
          disabled={disabled}
          className="focus-ring inline-flex h-10 items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 text-sm font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200 dark:hover:bg-emerald-500/20"
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
