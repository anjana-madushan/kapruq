import { Check } from 'lucide-react';
import ProductSkeletons from '@/components/products/ProductSkeletons';
import AssistantAvatar from './AssistantAvatar';

/** Search status labels start with this (see describeToolCall in lib/ai/agent.ts). */
const SEARCH_STATUS_PREFIX = '🔍';

interface StatusBubbleProps {
  /** Steps of the current agent round; the last one is happening now. */
  steps: string[];
}

/**
 * Live progress while the agent works: finished steps are ticked off, the current one has
 * animated dots, and placeholder cards show while a product search is running.
 */
export default function StatusBubble({ steps }: StatusBubbleProps) {
  const done = steps.slice(0, -1);
  const current = steps.at(-1) ?? '';
  const isSearching = current.startsWith(SEARCH_STATUS_PREFIX);

  return (
    <div className="flex animate-msg-in gap-2.5">
      <AssistantAvatar />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5">
        <div className="w-fit max-w-full rounded-2xl rounded-tl-md bg-zinc-100 px-3.5 py-2.5 text-sm dark:bg-zinc-800">
          {done.length > 0 && (
            <ol className="mb-1.5 space-y-1 text-xs text-zinc-500 dark:text-zinc-400">
              {done.map((step, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  <Check className="size-[13px] shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  {step.replace(/…$/, '')}
                </li>
              ))}
            </ol>
          )}
          <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-200">
            <span role="status" aria-live="polite">
              {current}
            </span>
            <span className="flex gap-1" aria-hidden>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="size-1.5 animate-dot rounded-full bg-emerald-500"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </span>
          </div>
        </div>
        {isSearching && <ProductSkeletons />}
      </div>
    </div>
  );
}
