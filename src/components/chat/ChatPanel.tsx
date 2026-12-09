'use client';

import { useEffect, useRef } from 'react';
import { useShoppingContext } from '@/context/ShoppingContext';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import QuickReplies from './QuickReplies';
import StatusBubble from './StatusBubble';
import WelcomeScreen from './WelcomeScreen';

export default function ChatPanel() {
  const { messages, isLoading, agentSteps, sendMessage, retryLastMessage, cart } = useShoppingContext();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, agentSteps]);

  const isEmpty = messages.length === 0;
  const last = messages.at(-1);
  // isLoading now lasts the whole request, so "thinking" only shows until the reply starts.
  const replyStarted =
    last?.role === 'assistant' &&
    Boolean(last.content || last.order || last.confirmation || last.error || last.products?.length);
  const steps =
    agentSteps.length > 0 ? agentSteps : isLoading && !replyStarted ? ['KapruQ is thinking…'] : [];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {isEmpty ? (
          <WelcomeScreen onSelect={sendMessage} disabled={isLoading} />
        ) : (
          // Centred reading column, so lines stay readable on wide screens.
          <div className="mx-auto flex max-w-3xl flex-col gap-5 px-3 py-6 sm:px-4">
            {messages.map((m) => (
              <MessageBubble
                key={m.id}
                message={m}
                // Retry only makes sense for the latest reply, and not mid-request.
                onRetry={m === last && m.error && !isLoading ? retryLastMessage : undefined}
                // Same for confirming an order: only the latest summary, and never mid-request.
                canConfirm={m === last && !isLoading}
              />
            ))}
            {steps.length > 0 && <StatusBubble steps={steps} />}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Composer: quick replies (mid-chat) + input, aligned with the message column. */}
      <div className="shrink-0 border-t border-zinc-200 bg-white px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-4 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto max-w-3xl">
          {!isEmpty && (
            <QuickReplies
              lastMessage={last}
              cartCount={cart.itemCount}
              onSelect={sendMessage}
              disabled={isLoading}
            />
          )}
          <ChatInput onSend={sendMessage} isLoading={isLoading} />
        </div>
      </div>
    </div>
  );
}
