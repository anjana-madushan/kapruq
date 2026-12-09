'use client';

import { useState, useCallback, useRef } from 'react';
import type { Message, OrderConfirmation, OrderSummary } from '@/types/chat';
import type { Product, ProductCategory } from '@/types/product';
import type { CartItem } from '@/types/cart';
import type { ChatCartItem } from '@/types/api';
import { usePersistentState } from './usePersistentState';
import { MAX_HISTORY_CONTENT_LENGTH, MAX_HISTORY_MESSAGES } from '@/lib/chat-limits';
import { confirmationToText } from '@/lib/order-confirmation';

/** Most recent messages kept in storage (the whole history is sent to the model each turn). */
const MAX_STORED_MESSAGES = 50;

function isStoredProduct(p: unknown): p is Product {
  const product = p as Product | null;
  return (
    typeof product?.id === 'string' &&
    typeof product.name === 'string' &&
    typeof product.price === 'number'
  );
}

function isStoredConfirmation(c: unknown): c is OrderConfirmation {
  const confirmation = c as OrderConfirmation | null;
  return (
    Array.isArray(confirmation?.items) &&
    confirmation.items.every((i) => typeof i?.name === 'string' && typeof i.lineTotal === 'number') &&
    typeof confirmation.recipient?.name === 'string' &&
    typeof confirmation.delivery?.city === 'string' &&
    typeof confirmation.sender?.name === 'string' &&
    typeof confirmation.grandTotal === 'number'
  );
}

/**
 * Rebuilds stored messages: turns ISO timestamp strings back into Dates and keeps only
 * well-formed products and confirmations, so a corrupted entry can't crash the cards.
 */
function reviveMessages(stored: unknown): Message[] | undefined {
  if (!Array.isArray(stored)) return undefined;
  return stored
    .filter(
      (m) =>
        typeof m?.id === 'string' &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string'
    )
    .map((m) => {
      const products = Array.isArray(m.products) ? m.products.filter(isStoredProduct) : [];
      return {
        ...m,
        timestamp: new Date(m.timestamp),
        products: products.length ? products : undefined,
        confirmation: isStoredConfirmation(m.confirmation) ? m.confirmation : undefined,
      } as Message;
    })
    .filter((m) => !Number.isNaN(m.timestamp.getTime()));
}

/** Drops empty assistant placeholders and keeps only the latest messages. */
function serializeMessages(messages: Message[]): Message[] {
  return messages
    .filter(
      (m) =>
        m.role === 'user' ||
        m.content ||
        m.order ||
        m.confirmation ||
        m.error ||
        m.products?.length
    )
    .slice(-MAX_STORED_MESSAGES);
}

/** User-facing reasons a reply failed. Never raw technical errors. */
const CHAT_ERRORS = {
  network: "Couldn't reach KapruQ. Check your connection and try again.",
  badRequest: "That message couldn't be sent. Please try rephrasing it.",
  server: 'Something went wrong on our side. Please try again.',
  interrupted: 'Reply interrupted.',
} as const;

/** 429 message, using the server's Retry-After (seconds) when present. */
function rateLimitedMessage(retryAfter: string | null): string {
  const seconds = Number(retryAfter);
  const wait =
    Number.isFinite(seconds) && seconds > 0
      ? seconds < 60
        ? `about ${Math.ceil(seconds)} seconds`
        : `about ${Math.ceil(seconds / 60)} minutes`
      : 'a moment';
  return `You're sending messages too quickly. Please wait ${wait} and try again.`;
}

/** Maps a failed HTTP response to a user-facing reason. */
function httpErrorMessage(response: Response): string {
  if (response.status === 429) return rateLimitedMessage(response.headers.get('Retry-After'));
  if (response.status === 400 || response.status === 413) return CHAT_ERRORS.badRequest;
  return CHAT_ERRORS.server;
}

/** An error whose message is already safe to show to the user. */
class ChatError extends Error {}

// Minimal shape that need from the MCP search result items
interface RawProduct {
  id: string;
  name: string;
  summary?: string;
  price?: { amount?: number | null; currency?: string };
  image_url?: string | null;
  in_stock?: boolean;
  category?: { slug?: string };
}

function mapCategory(slug = ''): ProductCategory {
  if (/gift|birthday|flower|cake|chocolate/i.test(slug)) return 'gifts';
  if (/grocer|food|beverage/i.test(slug)) return 'groceries';
  if (/electron|tech|phone|computer/i.test(slug)) return 'electronics';
  if (/home|furniture|kitchen/i.test(slug)) return 'home';
  if (/fashion|cloth|apparel|shirt/i.test(slug)) return 'fashion';
  return 'everyday';
}

function toProduct(raw: RawProduct): Product {
  return {
    id: raw.id,
    name: raw.name,
    description: raw.summary ?? '',
    price: raw.price?.amount ?? 0,
    currency: 'LKR',
    imageUrl: raw.image_url ?? '',
    category: mapCategory(raw.category?.slug),
    inStock: raw.in_stock ?? false,
  };
}

/**
 * Merges several result lists by taking turns (a1, b1, a2, b2, …) so every search is
 * visible in the first few cards, and drops products that appear more than once.
 */
function interleaveUnique(groups: Product[][]): Product[] {
  const seen = new Set<string>();
  const merged: Product[] = [];
  const longest = Math.max(0, ...groups.map((g) => g.length));

  for (let i = 0; i < longest; i++) {
    for (const group of groups) {
      const product = group[i];
      if (product && !seen.has(product.id)) {
        seen.add(product.id);
        merged.push(product);
      }
    }
  }
  return merged;
}

/**
 * What the model sees of a past message. History is text only, so a confirmation card is
 * added as text — otherwise the model wouldn't know what the user's "yes" refers to.
 */
function toHistoryContent(m: Message): string {
  const text = m.confirmation
    ? [m.content, confirmationToText(m.confirmation)].filter(Boolean).join('\n\n')
    : m.content;
  return text.slice(0, MAX_HISTORY_CONTENT_LENGTH);
}

function toChatCart(items: CartItem[]): ChatCartItem[] {
  return items.map(({ product, quantity }) => ({
    product_id: product.id,
    name: product.name,
    quantity,
    price: product.price,
  }));
}

export function useChat(sessionId: string, cartItems: CartItem[] = []) {
  const [messages, setMessages] = usePersistentState<Message[]>('messages', [], {
    revive: reviveMessages,
    serialize: serializeMessages,
  });
  // True for the whole request — until the stream ends, not just until the first text.
  const [isLoading, setIsLoading] = useState(false);
  // Progress steps of the current agent round (e.g. "🔍 Searching…", "💭 Reviewing results…").
  // The last one is what the agent is doing right now; empty when idle or while it's talking.
  const [agentSteps, setAgentSteps] = useState<string[]>([]);
  // Synchronous guard against overlapping requests (state updates are async).
  const inFlightRef = useRef(false);

  const send = useCallback(async (content: string, baseMessages: Message[]) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    const assistantId = crypto.randomUUID();
    // Every search in this reply (e.g. "cakes" and "toys") contributes a group; the reply
    // shows all of them combined, attached to this assistant message.
    const productGroups: Product[][] = [];
    let receivedReply = false; // any text or order arrived

    // Marks the assistant reply as failed, creating it if it doesn't exist yet.
    // Partial text already streamed is kept.
    const failReply = (reason: string) => {
      setMessages((prev) =>
        prev.some((m) => m.id === assistantId)
          ? prev.map((m) => (m.id === assistantId ? { ...m, error: reason } : m))
          : [
              ...prev,
              { id: assistantId, role: 'assistant', content: '', timestamp: new Date(), error: reason },
            ]
      );
    };

    try {
      let response: Response;
      try {
        response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: content,
            sessionId,
            // Failed replies are app messages, not conversation — keep them from the model.
            history: baseMessages
              .filter((m) => !m.error)
              .slice(-MAX_HISTORY_MESSAGES)
              .map((m) => ({ role: m.role, content: toHistoryContent(m) })),
            cart: toChatCart(cartItems),
          }),
        });
      } catch {
        throw new ChatError(CHAT_ERRORS.network);
      }

      if (!response.ok || !response.body) {
        throw new ChatError(httpErrorMessage(response));
      }

      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: 'assistant', content: '', timestamp: new Date() },
      ]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';

      while (true) {
        let chunk: ReadableStreamReadResult<Uint8Array>;
        try {
          chunk = await reader.read();
        } catch {
          throw new ChatError(receivedReply ? CHAT_ERRORS.interrupted : CHAT_ERRORS.network);
        }
        const { done, value } = chunk;
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });

        // Split on SSE event boundaries
        const events = sseBuffer.split('\n\n');
        sseBuffer = events.pop() ?? '';

        for (const event of events) {
          const dataLine = event.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue;

          try {
            const parsed = JSON.parse(dataLine.slice(6)) as {
              type: string;
              content?: string;
              message?: string;
              items?: RawProduct[];
              order?: OrderSummary;
              confirmation?: OrderConfirmation;
            };

            if (parsed.type === 'error') {
              failReply(parsed.message || CHAT_ERRORS.server);
              setAgentSteps([]);
              receivedReply = true; // the failure is already shown; don't add a second one
            } else if (parsed.type === 'status' && parsed.content) {
              const step = parsed.content;
              setAgentSteps((prev) => (prev.at(-1) === step ? prev : [...prev, step]));
            } else if (parsed.type === 'text' && parsed.content) {
              setAgentSteps([]); // the model is talking again — the progress steps are done
              receivedReply = true;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + parsed.content }
                    : m
                )
              );
            } else if (parsed.type === 'products' && parsed.items?.length) {
              productGroups.push(parsed.items.map(toProduct));
              const products = interleaveUnique(productGroups);
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, products } : m))
              );
            } else if (parsed.type === 'confirm' && parsed.confirmation) {
              const confirmation = parsed.confirmation;
              receivedReply = true;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, confirmation } : m))
              );
            } else if (parsed.type === 'order' && parsed.order) {
              const order = parsed.order;
              receivedReply = true;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, order } : m))
              );
            }
          } catch {
            // malformed event — skip
          }
        }
      }

      // Stream closed cleanly but nothing came back — treat as a failure, not silence.
      if (!receivedReply) throw new ChatError(CHAT_ERRORS.server);
    } catch (err) {
      failReply(err instanceof ChatError ? err.message : CHAT_ERRORS.server);
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
      setAgentSteps([]);
    }
  }, [sessionId, cartItems, setMessages]);

  const sendMessage = useCallback(
    (content: string) => send(content, messages),
    [send, messages]
  );

  /** Re-sends the latest user message, replacing it and its failed reply. */
  const retryLastMessage = useCallback(() => {
    const lastUserIndex = messages.findLastIndex((m) => m.role === 'user');
    if (lastUserIndex === -1) return;
    const base = messages.slice(0, lastUserIndex);
    setMessages(base);
    void send(messages[lastUserIndex].content, base);
  }, [messages, send, setMessages]);

  const clearMessages = useCallback(() => setMessages([]), [setMessages]);

  const agentStatus = agentSteps.at(-1) ?? null;

  return {
    messages,
    isLoading,
    agentStatus,
    agentSteps,
    sendMessage,
    retryLastMessage,
    clearMessages,
  };
}
