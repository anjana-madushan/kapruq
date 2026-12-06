'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import { useShoppingContext } from '@/context/ShoppingContext';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import SuggestedPrompts from './SuggestedPrompts';
import CategoryCards from './CategoryCards';
import CategoryChips from './CategoryChips';

export default function ChatPanel() {
  const { messages, isLoading, agentStatus, sendMessage, retryLastMessage } = useShoppingContext();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, agentStatus]);

  const isEmpty = messages.length === 0;
  const last = messages.at(-1);
  // isLoading now lasts the whole request, so "thinking" only shows until the reply starts.
  const replyStarted = last?.role === 'assistant' && Boolean(last.content || last.order || last.error);
  const indicator = agentStatus ?? (isLoading && !replyStarted ? 'KapruQ is thinking…' : null);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {isEmpty ? (
          // min-h-full (not h-full) so the welcome content scrolls instead of clipping on short screens.
          <div className="flex min-h-full flex-col items-center justify-center gap-6 py-6 text-center">
            <div className="flex flex-col items-center gap-2">
              <Image
                src="/android-chrome-192x192.png"
                alt=""
                width={56}
                height={56}
                className="rounded-2xl shadow-sm"
              />
              <h1 className="text-lg font-semibold text-zinc-800 dark:text-zinc-100">
                Hi! I&apos;m KapruQ.
              </h1>
              <p className="max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
                Tell me what you&apos;re looking for, or start with a category or an idea below.
              </p>
            </div>
            <CategoryCards onSelect={sendMessage} disabled={isLoading} />
            <SuggestedPrompts onSelect={sendMessage} />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {messages.map((m) => (
              <MessageBubble
                key={m.id}
                message={m}
                // Retry only makes sense for the latest reply, and not mid-request.
                onRetry={m === last && m.error && !isLoading ? retryLastMessage : undefined}
              />
            ))}
            {indicator && (
              <div className="flex justify-start" role="status" aria-live="polite">
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm bg-zinc-100 px-4 py-2.5 text-sm text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  {indicator}
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer: category chips (mid-chat) + input share one bordered footer. */}
      <div className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        {!isEmpty && <CategoryChips onSelect={sendMessage} disabled={isLoading} />}
        <ChatInput onSend={sendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
}
