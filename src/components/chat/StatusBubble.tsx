import AssistantAvatar from './AssistantAvatar';

interface StatusBubbleProps {
  /** What the agent is doing, e.g. "🚚 Checking delivery to Kandy…". */
  label: string;
}

/** Live progress while the agent works: the current step plus animated typing dots. */
export default function StatusBubble({ label }: StatusBubbleProps) {
  return (
    <div className="flex animate-msg-in gap-2.5">
      <AssistantAvatar />
      <div className="flex w-fit items-center gap-2 rounded-2xl rounded-tl-md bg-zinc-100 px-3.5 py-2.5 text-sm text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
        <span role="status" aria-live="polite">
          {label}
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
  );
}
