/** Placeholder cards shown while the agent is searching, shaped like ProductCard. */
export default function ProductSkeletons({ count = 3 }: { count?: number }) {
  return (
    <div className="flex gap-2.5 overflow-hidden" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="relative w-[168px] shrink-0 overflow-hidden rounded-2xl border border-zinc-200 bg-white sm:w-[184px] dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="h-[124px] bg-zinc-100 dark:bg-zinc-800" />
          <div className="space-y-2 p-3">
            <div className="h-3 w-4/5 rounded bg-zinc-100 dark:bg-zinc-800" />
            <div className="h-3 w-3/5 rounded bg-zinc-100 dark:bg-zinc-800" />
            <div className="h-3 w-2/5 rounded bg-zinc-100 dark:bg-zinc-800" />
            <div className="h-10 rounded-full bg-zinc-100 dark:bg-zinc-800" />
          </div>
          {/* A light band sweeping across signals "loading". */}
          <div className="absolute inset-0 -translate-x-full animate-shimmer bg-linear-to-r from-transparent via-white/50 to-transparent dark:via-white/5" />
        </div>
      ))}
    </div>
  );
}
