import ReactMarkdown from 'react-markdown';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import type { Message } from '@/types/chat';
import ProductCarousel from '@/components/products/ProductCarousel';
import OrderCard from './OrderCard';

interface MessageBubbleProps {
  message: Message;
  /** Shown as a "Try again" button on a failed reply. */
  onRetry?: () => void;
}

export default function MessageBubble({ message, onRetry }: MessageBubbleProps) {
  if (!message.content && !message.order && !message.error && message.role === 'assistant') {
    return null;
  }

  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-2`}>
        {message.content && (
          <div
            className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              isUser
                ? 'rounded-tr-sm bg-emerald-600 text-white'
                : 'rounded-tl-sm bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100'
            }`}
          >
            {isUser ? (
              message.content
            ) : (
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                  ul: ({ children }) => <ul className="mb-2 ml-4 list-disc space-y-1">{children}</ul>,
                  ol: ({ children }) => <ol className="mb-2 ml-4 list-decimal space-y-1">{children}</ol>,
                  li: ({ children }) => <li>{children}</li>,
                  h1: ({ children }) => <p className="mb-1 font-semibold">{children}</p>,
                  h2: ({ children }) => <p className="mb-1 font-semibold">{children}</p>,
                  h3: ({ children }) => <p className="mb-1 font-semibold">{children}</p>,
                  code: ({ children }) => <code className="rounded bg-zinc-200 px-1 text-xs dark:bg-zinc-700">{children}</code>,
                  a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="underline">{children}</a>,
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}
          </div>
        )}
        {message.products && message.products.length > 0 && (
          <ProductCarousel products={message.products} />
        )}
        {message.order && <OrderCard order={message.order} />}
        {message.error && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-2 rounded-2xl rounded-tl-sm border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{message.error}</span>
            {onRetry && (
              <button
                onClick={onRetry}
                className="ml-auto flex items-center gap-1 rounded-full border border-red-300 px-2.5 py-1 text-xs font-medium hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900/40"
              >
                <RotateCcw className="h-3 w-3" />
                Try again
              </button>
            )}
          </div>
        )}
        <span className="px-1 text-[10px] text-zinc-400">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}
