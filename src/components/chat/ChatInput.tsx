'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { MAX_MESSAGE_LENGTH } from '@/lib/chat-limits';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
}

/** Show the character counter only when the user gets close to the limit. */
const COUNTER_FROM = Math.floor(MAX_MESSAGE_LENGTH * 0.85);
const MAX_HEIGHT_PX = 160;

export default function ChatInput({ onSend, isLoading }: ChatInputProps) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const wasLoadingRef = useRef(isLoading);

  // When a reply finishes, put the cursor back in the input so the user can keep typing.
  // Only on devices with a mouse: on touch screens this would pop the keyboard open unasked.
  useEffect(() => {
    if (wasLoadingRef.current && !isLoading && window.matchMedia('(pointer: fine)').matches) {
      textareaRef.current?.focus({ preventScroll: true });
    }
    wasLoadingRef.current = isLoading;
  }, [isLoading]);

  const canSend = !isLoading && value.trim().length > 0;

  const resize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT_PX)}px`;
  };

  const submit = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // isComposing: don't send while an IME (e.g. Sinhala/Tamil input) is still composing a word.
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const length = value.length;
  const showCounter = length >= COUNTER_FROM;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-end gap-2 rounded-3xl border border-zinc-300 bg-white p-1.5 pl-4 shadow-sm focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-900"
    >
      <label htmlFor="kq-input" className="sr-only">
        Message KapruQ
      </label>
      <textarea
        id="kq-input"
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onInput={resize}
        placeholder={isLoading ? 'KapruQ is working…' : 'Ask KapruQ anything...'}
        maxLength={MAX_MESSAGE_LENGTH}
        disabled={isLoading}
        aria-describedby={showCounter ? 'kq-count' : undefined}
        className="max-h-40 min-h-10 flex-1 resize-none bg-transparent py-2.5 text-sm leading-5 text-zinc-900 placeholder:text-zinc-500 focus:outline-none disabled:cursor-not-allowed dark:text-zinc-100 dark:placeholder:text-zinc-400"
      />
      {showCounter && (
        <span
          id="kq-count"
          className={`mb-3 shrink-0 text-[11px] tabular-nums ${
            length >= MAX_MESSAGE_LENGTH
              ? 'font-semibold text-red-600 dark:text-red-400'
              : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          {length.toLocaleString()}/{MAX_MESSAGE_LENGTH.toLocaleString()}
        </span>
      )}
      <button
        type="submit"
        disabled={!canSend}
        aria-label="Send message"
        className="focus-ring flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:bg-zinc-200 disabled:text-zinc-500 dark:disabled:bg-zinc-800"
      >
        <ArrowUp className="size-5" strokeWidth={2.5} aria-hidden />
      </button>
    </form>
  );
}
