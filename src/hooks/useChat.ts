'use client';

import { useState, useCallback } from 'react';
import type { Message, OrderSummary } from '@/types/chat';
import type { Product, ProductCategory } from '@/types/product';
import type { CartItem } from '@/types/cart';
import type { ChatCartItem } from '@/types/api';
import { usePersistentState } from './usePersistentState';

/** Most recent messages kept in storage (the whole history is sent to the model each turn). */
const MAX_STORED_MESSAGES = 50;

/** Rebuilds stored messages, turning ISO timestamp strings back into Dates. */
function reviveMessages(stored: unknown): Message[] | undefined {
  if (!Array.isArray(stored)) return undefined;
  return stored
    .filter(
      (m) =>
        typeof m?.id === 'string' &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string'
    )
    .map((m) => ({ ...m, timestamp: new Date(m.timestamp) }) as Message)
    .filter((m) => !Number.isNaN(m.timestamp.getTime()));
}

/** Drops empty assistant placeholders and keeps only the latest messages. */
function serializeMessages(messages: Message[]): Message[] {
  return messages
    .filter((m) => m.role === 'user' || m.content || m.order)
    .slice(-MAX_STORED_MESSAGES);
}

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

function toChatCart(items: CartItem[]): ChatCartItem[] {
  return items.map(({ product, quantity }) => ({
    product_id: product.id,
    name: product.name,
    quantity,
    price: product.price,
  }));
}

export function useChat(
  sessionId: string,
  onProducts?: (products: Product[]) => void,
  cartItems: CartItem[] = []
) {
  const [messages, setMessages] = usePersistentState<Message[]>('messages', [], {
    revive: reviveMessages,
    serialize: serializeMessages,
  });
  const [isLoading, setIsLoading] = useState(false);
  // What the agent is doing right now (e.g. "Checking delivery to Kandy…"); null when idle.
  const [agentStatus, setAgentStatus] = useState<string | null>(null);

  const sendMessage = useCallback(async (content: string) => {
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    const assistantId = crypto.randomUUID();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          sessionId,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          cart: toChatCart(cartItems),
        }),
      });

      if (!response.ok) throw new Error('Chat request failed');

      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: 'assistant', content: '', timestamp: new Date() },
      ]);

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';
      let firstText = true;

      while (true) {
        const { done, value } = await reader.read();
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
              items?: RawProduct[];
              order?: OrderSummary;
            };

            if (parsed.type === 'status' && parsed.content) {
              setAgentStatus(parsed.content);
            } else if (parsed.type === 'text' && parsed.content) {
              setAgentStatus(null); // the model is talking again — progress label no longer applies
              if (firstText) {
                setIsLoading(false);
                firstText = false;
              }
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + parsed.content }
                    : m
                )
              );
            } else if (parsed.type === 'products' && parsed.items?.length) {
              onProducts?.(parsed.items.map(toProduct));
            } else if (parsed.type === 'order' && parsed.order) {
              const order = parsed.order;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, order } : m))
              );
            }
          } catch {
            // malformed event — skip
          }
        }
      }
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setIsLoading(false);
      setAgentStatus(null);
    }
  }, [messages, sessionId, onProducts, cartItems, setMessages]);

  const clearMessages = useCallback(() => setMessages([]), [setMessages]);

  return { messages, isLoading, agentStatus, sendMessage, clearMessages };
}
