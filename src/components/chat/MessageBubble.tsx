import ReactMarkdown, { type Components } from 'react-markdown';
import { RotateCcw, TriangleAlert } from 'lucide-react';
import type { Message } from '@/types/chat';
import { formatFullDateTime, formatMessageTime } from '@/lib/format-date';
import AssistantAvatar from './AssistantAvatar';
import OrderCard from './OrderCard';
import OrderConfirmCard from './OrderConfirmCard';
import ProductCarousel from '@/components/products/ProductCarousel';

interface MessageBubbleProps {
  message: Message;
  /** Shown as a "Try again" button on a failed reply. */
  onRetry?: () => void;
  /** Whether this reply's order summary can still be confirmed (latest reply, agent idle). */
  canConfirm?: boolean;
}

const MARKDOWN: Components = {
  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  ul: ({ children }) => (
    <ul className="mb-2 ml-4 list-disc space-y-1 marker:text-emerald-500">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-2 ml-4 list-decimal space-y-1 marker:text-emerald-600">{children}</ol>
  ),
  li: ({ children }) => <li>{children}</li>,
  h1: ({ children }) => <p className="mb-1 font-semibold">{children}</p>,
  h2: ({ children }) => <p className="mb-1 font-semibold">{children}</p>,
  h3: ({ children }) => <p className="mb-1 font-semibold">{children}</p>,
  code: ({ children }) => (
    <code className="rounded bg-zinc-200 px-1 text-xs dark:bg-zinc-700">{children}</code>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-emerald-700 underline underline-offset-2 dark:text-emerald-400"
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ),
};

/** When the message was sent: date and time, with the full date on hover. */
function Timestamp({ date }: { date: Date }) {
  return (
    <time
      dateTime={date.toISOString()}
      title={formatFullDateTime(date)}
      className="px-0.5 text-[11px] text-zinc-500 dark:text-zinc-400"
    >
      {formatMessageTime(date)}
    </time>
  );
}

function ErrorNotice({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800 sm:max-w-[85%] dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200"
    >
      <TriangleAlert className="size-[18px] shrink-0" aria-hidden />
      <p className="min-w-0 flex-1">{text}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border border-red-300 bg-white px-3.5 text-sm font-medium text-red-800 hover:bg-red-100 dark:border-red-800 dark:bg-transparent dark:text-red-200 dark:hover:bg-red-900/40"
        >
          <RotateCcw className="size-3.5" aria-hidden />
          Try again
        </button>
      )}
    </div>
  );
}

export default function MessageBubble({ message, onRetry, canConfirm = false }: MessageBubbleProps) {
  if (message.role === 'user') {
    return (
      <div className="flex animate-msg-in flex-col items-end gap-1">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-md bg-emerald-700 px-3.5 py-2.5 text-sm text-white sm:max-w-[75%]">
          {message.content}
        </div>
        <Timestamp date={message.timestamp} />
      </div>
    );
  }

  // An assistant reply that hasn't produced anything yet is represented by the status bubble.
  if (
    !message.content &&
    !message.order &&
    !message.confirmation &&
    !message.error &&
    !message.products?.length
  ) {
    return null;
  }

  return (
    <div className="flex animate-msg-in gap-2.5">
      <AssistantAvatar />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5">
        {message.content && (
          <div className="w-fit max-w-full break-words rounded-2xl rounded-tl-md bg-zinc-100 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-800 sm:max-w-[85%] dark:bg-zinc-800 dark:text-zinc-100">
            <ReactMarkdown components={MARKDOWN}>{message.content}</ReactMarkdown>
          </div>
        )}
        {message.products && message.products.length > 0 && (
          <ProductCarousel products={message.products} />
        )}
        {message.confirmation && (
          <OrderConfirmCard
            confirmation={message.confirmation}
            // Once the order exists, its summary is history.
            actionable={canConfirm && !message.order}
          />
        )}
        {message.order && <OrderCard order={message.order} />}
        {message.error && <ErrorNotice text={message.error} onRetry={onRetry} />}
        <Timestamp date={message.timestamp} />
      </div>
    </div>
  );
}
