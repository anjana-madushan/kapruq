'use client';

const SUGGESTIONS = [
  "I forgot my wife's birthday 😅",
  "I just moved into a new place",
  "I need a gift under LKR 2,000",
  "What can be delivered today?",
  "Help me plan a grocery run",
];

interface SuggestedPromptsProps {
  onSelect: (prompt: string) => void;
  disabled?: boolean;
}

export default function SuggestedPrompts({ onSelect, disabled }: SuggestedPromptsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {SUGGESTIONS.map((s) => (
        <button
          key={s}
          onClick={() => onSelect(s)}
          disabled={disabled}
          className="focus-ring min-h-10 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm text-zinc-700 hover:border-emerald-300 hover:text-emerald-800 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-700 dark:hover:text-emerald-200"
        >
          {s}
        </button>
      ))}
    </div>
  );
}
