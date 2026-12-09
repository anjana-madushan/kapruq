import OpenAI from 'openai';
import { z } from 'zod';
import { buildSystemPrompt } from './prompts';
import { callTool } from '@/lib/mcp/client';
import type { ChatRequest } from '@/types/api';
import type { OrderConfirmation, OrderSummary } from '@/types/chat';

// The SDK default timeout is 10 minutes; a chat turn should fail fast instead.
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 60_000 });
// `||` (not `??`) so an empty OPENAI_MODEL= in .env falls back to the default.
const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

// ---------------------------------------------------------------------------
// Tool definitions — OpenAI reads these descriptions to decide when to call
// ---------------------------------------------------------------------------

const KAPRUKA_TOOLS: OpenAI.Chat.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'kapruka_search_products',
      description:
        'Search products on Kapruka.com. Use whenever the user asks about specific items, wants recommendations, or needs to browse. Returns prices in LKR, stock status, and product IDs needed for ordering.',
      parameters: {
        type: 'object',
        properties: {
          q: { type: 'string', description: 'Search query (e.g. "birthday cake", "roses for wife")' },
          category: { type: 'string', description: 'Category filter e.g. Birthday, Flowers, Cakes, Chocolates, Groceries, Electronics' },
          limit: { type: 'integer', description: 'Results to return (default 6, max 20)', default: 6 },
          min_price: { type: 'number', description: 'Min price in LKR' },
          max_price: { type: 'number', description: 'Max price in LKR' },
          in_stock_only: { type: 'boolean', default: false },
          sort: { type: 'string', enum: ['relevance', 'price_asc', 'price_desc', 'newest', 'bestseller'], default: 'relevance' },
        },
        required: ['q'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_get_product',
      description: 'Get full details for a specific Kapruka product by ID — variants, images, shipping info. Use when the user wants more detail on a product from search results.',
      parameters: {
        type: 'object',
        properties: {
          product_id: { type: 'string', description: 'Kapruka product ID (e.g. "cake00ka002034")' },
        },
        required: ['product_id'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_list_categories',
      description: 'List all Kapruka product categories. Use when the user wants to explore what\'s available or asks "what can I buy?"',
      parameters: {
        type: 'object',
        properties: {
          depth: { type: 'integer', description: 'Sub-category levels (1 or 2)', default: 1 },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_list_delivery_cities',
      description: 'Search for valid Sri Lankan city names Kapruka delivers to. Use to confirm exact city names before checking delivery or creating an order.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Partial city name (e.g. "colombo", "galle")' },
          limit: { type: 'integer', default: 10 },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_check_delivery',
      description: 'Check if Kapruka delivers to a city on a date and get the flat delivery fee. Use when the user asks about delivery timing or cost.',
      parameters: {
        type: 'object',
        properties: {
          city: { type: 'string', description: 'City name in Sri Lanka (e.g. "Colombo 03", "Galle")' },
          delivery_date: { type: 'string', description: 'Target date YYYY-MM-DD. Omit to check today.' },
          product_id: { type: 'string', description: 'Optional — enables perishable freshness warning for cakes/flowers' },
        },
        required: ['city'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_create_order',
      description: 'Create a Kapruka guest-checkout order and return a click-to-pay link. Use ONLY when the user explicitly confirms they want to place an order. The link expires in 60 minutes.',
      parameters: {
        type: 'object',
        properties: {
          cart: {
            type: 'array',
            description: '1–30 items',
            items: {
              type: 'object',
              properties: {
                product_id: { type: 'string' },
                quantity: { type: 'integer', default: 1 },
                icing_text: { type: 'string', description: 'Cake icing text only' },
              },
              required: ['product_id'],
              additionalProperties: false,
            },
          },
          recipient: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              phone: { type: 'string', description: 'e.g. 077XXXXXXX or +9477XXXXXXX' },
            },
            required: ['name', 'phone'],
            additionalProperties: false,
          },
          delivery: {
            type: 'object',
            properties: {
              address: { type: 'string' },
              city: { type: 'string', description: 'Must be a valid Kapruka delivery city' },
              date: { type: 'string', description: 'YYYY-MM-DD, today or future' },
              location_type: { type: 'string', enum: ['house', 'apartment', 'office', 'other'], default: 'house' },
              instructions: { type: 'string' },
            },
            required: ['address', 'city', 'date'],
            additionalProperties: false,
          },
          sender: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              anonymous: { type: 'boolean', default: false },
            },
            required: ['name'],
            additionalProperties: false,
          },
          gift_message: { type: 'string', description: 'Up to 300 chars' },
        },
        required: ['cart', 'recipient', 'delivery', 'sender'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'kapruka_track_order',
      description: 'Track a placed Kapruka order by order number. The order number comes from the customer\'s confirmation email (e.g. "VIMP34456CB2") — NOT from kapruka_create_order.',
      parameters: {
        type: 'object',
        properties: {
          order_number: { type: 'string', description: 'e.g. "VIMP34456CB2"' },
        },
        required: ['order_number'],
        additionalProperties: false,
      },
    },
  },
];

/** App tool (handled here, not by Kapruka): shows the order summary as a confirmation card. */
const ORDER_SUMMARY_TOOL = 'show_order_summary';

const APP_TOOLS: OpenAI.Chat.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: ORDER_SUMMARY_TOOL,
      description:
        'Show the order summary to the user as a confirmation card with "Yes, place order" and "Edit details" buttons. ' +
        'Call this before kapruka_create_order, once all details are collected and delivery is checked, and again whenever a detail changes. ' +
        'The app calculates the totals.',
      parameters: {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            description: 'The items to order, 1–30, from the Current cart',
            items: {
              type: 'object',
              properties: {
                product_id: { type: 'string' },
                name: { type: 'string' },
                quantity: { type: 'integer' },
                unit_price: { type: 'number', description: 'LKR per item' },
                icing_text: { type: 'string', description: 'Cake icing text only' },
              },
              required: ['product_id', 'name', 'quantity', 'unit_price'],
              additionalProperties: false,
            },
          },
          recipient: {
            type: 'object',
            properties: { name: { type: 'string' }, phone: { type: 'string' } },
            required: ['name', 'phone'],
            additionalProperties: false,
          },
          delivery: {
            type: 'object',
            properties: {
              address: { type: 'string' },
              city: { type: 'string', description: 'The confirmed Kapruka delivery city' },
              date: { type: 'string', description: 'YYYY-MM-DD' },
              instructions: { type: 'string' },
            },
            required: ['address', 'city', 'date'],
            additionalProperties: false,
          },
          sender: {
            type: 'object',
            properties: { name: { type: 'string' }, anonymous: { type: 'boolean' } },
            required: ['name'],
            additionalProperties: false,
          },
          gift_message: { type: 'string', description: 'Up to 300 chars' },
          delivery_fee: { type: 'number', description: 'LKR, from kapruka_check_delivery' },
        },
        required: ['items', 'recipient', 'delivery', 'sender', 'delivery_fee'],
        additionalProperties: false,
      },
    },
  },
];

const ALL_TOOLS = [...KAPRUKA_TOOLS, ...APP_TOOLS];

// ---------------------------------------------------------------------------
// Tool execution — calls MCP and returns result as string for OpenAI
// ---------------------------------------------------------------------------

type ParsedArgs =
  | { ok: true; args: Record<string, unknown> }
  | { ok: false; error: string };

/**
 * Parses model-generated tool arguments without throwing. A bad payload is
 * reported back to the model as the tool result so it can retry next round.
 */
function parseToolArgs(raw: string): ParsedArgs {
  // Tools with no required params may stream an empty string instead of "{}".
  if (raw.trim() === '') return { ok: true, args: {} };

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ok: false, error: 'arguments must be a JSON object' };
    }
    return { ok: true, args: parsed as Record<string, unknown> };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'invalid JSON' };
  }
}

/** Tools whose results the app parses itself, so they must return JSON. */
const JSON_RESULT_TOOLS = new Set([
  'kapruka_search_products',
  'kapruka_get_product',
  'kapruka_create_order',
]);

async function executeTool(name: string, args: Record<string, unknown>): Promise<string> {
  const enriched = JSON_RESULT_TOOLS.has(name) ? { ...args, response_format: 'json' } : args;
  try {
    return await callTool(name, { params: enriched });
  } catch (err) {
    return `Error calling ${name}: ${err instanceof Error ? err.message : 'Unknown error'}`;
  }
}

// ---------------------------------------------------------------------------
// SSE helpers
// ---------------------------------------------------------------------------

function sseText(encoder: TextEncoder, content: string): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify({ type: 'text', content })}\n\n`);
}

function sseProducts(encoder: TextEncoder, items: unknown[]): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify({ type: 'products', items })}\n\n`);
}

function sseStatus(encoder: TextEncoder, content: string): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify({ type: 'status', content })}\n\n`);
}

function sseOrder(encoder: TextEncoder, order: OrderSummary): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify({ type: 'order', order })}\n\n`);
}

function sseConfirm(encoder: TextEncoder, confirmation: OrderConfirmation): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify({ type: 'confirm', confirmation })}\n\n`);
}

/** App-level failure (not model output): shown as an error bubble, never added to history. */
function sseError(encoder: TextEncoder, message: string): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify({ type: 'error', message })}\n\n`);
}

const FRIENDLY_SERVER_ERROR = 'Something went wrong on our side. Please try again.';

// ---------------------------------------------------------------------------
// Order parsing — validates kapruka_create_order output before the UI trusts it
// ---------------------------------------------------------------------------

const CreateOrderResultSchema = z.object({
  order_ref: z.string().min(1),
  // https only: the URL becomes a clickable button, so never allow javascript: etc.
  checkout_url: z.url().refine((u) => u.startsWith('https://'), 'must be https'),
  expires_at: z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'must be a date'),
  summary: z.object({
    items_total: z.number(),
    delivery_fee: z.number(),
    addons_total: z.number().optional(),
    grand_total: z.number(),
    currency: z.string().min(1),
  }),
});

/** Returns the order for the payment card, or null if the result isn't a valid order. */
function toOrderSummary(rawResult: string): OrderSummary | null {
  let json: unknown;
  try {
    json = JSON.parse(rawResult);
  } catch {
    return null; // e.g. an error message from Kapruka — the model will explain it
  }

  const parsed = CreateOrderResultSchema.safeParse(json);
  if (!parsed.success) return null;

  const { order_ref, checkout_url, expires_at, summary } = parsed.data;
  return {
    orderRef: order_ref,
    checkoutUrl: checkout_url,
    expiresAt: new Date(expires_at).toISOString(),
    currency: summary.currency,
    itemsTotal: summary.items_total,
    deliveryFee: summary.delivery_fee,
    addonsTotal: summary.addons_total ?? 0,
    grandTotal: summary.grand_total,
  };
}

// ---------------------------------------------------------------------------
// Order summary — validates show_order_summary arguments; totals are computed here
// ---------------------------------------------------------------------------

/** Optional text: models sometimes send null or "" for fields they don't use. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || undefined);

const OrderSummaryArgsSchema = z.object({
  items: z
    .array(
      z.object({
        product_id: z.string().trim().min(1),
        name: z.string().trim().min(1).max(300),
        quantity: z.number().int().min(1).max(99),
        unit_price: z.number().nonnegative(),
        icing_text: optionalText(100),
      })
    )
    .min(1)
    .max(30),
  recipient: z.object({ name: z.string().trim().min(1), phone: z.string().trim().min(7) }),
  delivery: z.object({
    address: z.string().trim().min(1),
    city: z.string().trim().min(1),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD'),
    instructions: optionalText(500),
  }),
  sender: z.object({
    name: z.string().trim().min(1),
    anonymous: z.boolean().nullish().transform((v) => v ?? false),
  }),
  gift_message: optionalText(300),
  delivery_fee: z.number().nonnegative(),
});

type OrderSummaryResult =
  | { ok: true; confirmation: OrderConfirmation; toolResult: string }
  | { ok: false; toolResult: string };

/**
 * Builds the confirmation card from the model's arguments. Prices of items in the user's
 * cart come from the cart, and all totals are calculated here, so the card never shows
 * the model's arithmetic.
 */
function buildOrderConfirmation(
  args: Record<string, unknown>,
  cart: ChatRequest['cart'] = []
): OrderSummaryResult {
  const parsed = OrderSummaryArgsSchema.safeParse(args);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join('.') || 'arguments'}: ${i.message}`)
      .join('; ');
    return {
      ok: false,
      toolResult: `Error: the summary was not shown (${issues}). Fix the arguments and call ${ORDER_SUMMARY_TOOL} again.`,
    };
  }

  const a = parsed.data;
  const cartPrices = new Map(cart.map((i) => [i.product_id, i.price]));
  const items = a.items.map((i) => {
    const unitPrice = cartPrices.get(i.product_id) ?? i.unit_price;
    return {
      productId: i.product_id,
      name: i.name,
      quantity: i.quantity,
      unitPrice,
      lineTotal: unitPrice * i.quantity,
      icingText: i.icing_text,
    };
  });
  const itemsTotal = items.reduce((sum, i) => sum + i.lineTotal, 0);

  const confirmation: OrderConfirmation = {
    items,
    recipient: a.recipient,
    delivery: a.delivery,
    sender: a.sender,
    giftMessage: a.gift_message,
    currency: 'LKR',
    itemsTotal,
    deliveryFee: a.delivery_fee,
    grandTotal: itemsTotal + a.delivery_fee,
  };

  return {
    ok: true,
    confirmation,
    toolResult:
      `The summary is now shown to the user as a card (items total LKR ${itemsTotal.toLocaleString()}, ` +
      `delivery LKR ${a.delivery_fee.toLocaleString()}, total LKR ${confirmation.grandTotal.toLocaleString()}) ` +
      'with "Yes, place order" and "Edit details" buttons. Reply with one short sentence asking the user to ' +
      'confirm or change anything; do not repeat the details. Do not call kapruka_create_order until the user ' +
      'explicitly says yes, and then use exactly these details.',
  };
}

// ---------------------------------------------------------------------------
// Status labels — human-readable progress shown while tools run
// ---------------------------------------------------------------------------

function str(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function describeToolCall(name: string, args: Record<string, unknown>): string {
  switch (name) {
    case 'kapruka_search_products': {
      const q = str(args.q);
      return q ? `🔍 Searching Kapruka for "${q}"…` : '🔍 Searching Kapruka…';
    }
    case 'kapruka_get_product':
      return '📦 Getting product details…';
    case 'kapruka_list_categories':
      return '🗂️ Browsing categories…';
    case 'kapruka_list_delivery_cities': {
      const query = str(args.query);
      return query ? `📍 Looking up cities matching "${query}"…` : '📍 Looking up delivery cities…';
    }
    case 'kapruka_check_delivery': {
      const city = str(args.city);
      return city ? `🚚 Checking delivery to ${city}…` : '🚚 Checking delivery…';
    }
    case ORDER_SUMMARY_TOOL:
      return '📝 Preparing your order summary…';
    case 'kapruka_create_order':
      return '🧾 Creating your order…';
    case 'kapruka_track_order': {
      const order = str(args.order_number);
      return order ? `📬 Tracking order ${order}…` : '📬 Tracking your order…';
    }
    default:
      return '⏳ Working on it…';
  }
}

// ---------------------------------------------------------------------------
// Agentic loop — streams SSE events; emits products when search tool runs
// ---------------------------------------------------------------------------

/** Max model turns that may request tools before we force a final answer. */
const MAX_TOOL_ROUNDS = 5;

type ToolCall = OpenAI.Chat.ChatCompletionMessageFunctionToolCall;
type Message = OpenAI.Chat.ChatCompletionMessageParam;

/** Describes the UI cart so the agent can check it out with real product IDs. */
function buildCartContext(cart: ChatRequest['cart'] = []): string {
  if (cart.length === 0) return 'Current cart: empty.';

  const lines = cart.map(
    (i) => `- ${i.name} (product_id: ${i.product_id}) × ${i.quantity} — LKR ${(i.price * i.quantity).toLocaleString()}`
  );
  const total = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return [
    'Current cart (from the shopping UI; use these product IDs and quantities for kapruka_create_order):',
    ...lines,
    `Estimated items total: LKR ${total.toLocaleString()} (final total comes from kapruka_create_order).`,
  ].join('\n');
}

function buildMessages(request: ChatRequest): Message[] {
  return [
    { role: 'system', content: buildSystemPrompt() },
    ...(request.history ?? []).map((h) => ({
      role: h.role as 'user' | 'assistant',
      content: h.content,
    })),
    { role: 'system', content: buildCartContext(request.cart) },
    { role: 'user', content: request.message },
  ];
}

export function runAgentStream(request: ChatRequest): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      const messages = buildMessages(request);
      let hasEmittedText = false;

      // Streams one model turn to the client. Returns the turn's text and any tool calls.
      async function streamTurn(allowTools: boolean) {
        const stream = await openai.chat.completions.create({
          model: MODEL,
          messages,
          tools: ALL_TOOLS,
          tool_choice: allowTools ? 'auto' : 'none',
          stream: true,
        });

        const toolCallMap = new Map<number, { id: string; name: string; args: string }>();
        let content = '';
        let isFirstChunkOfTurn = true;

        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta;

          if (delta?.content) {
            const prefix = isFirstChunkOfTurn && hasEmittedText ? '\n\n' : '';
            isFirstChunkOfTurn = false;
            hasEmittedText = true;
            content += delta.content;
            controller.enqueue(sseText(encoder, prefix + delta.content));
          }

          for (const tc of delta?.tool_calls ?? []) {
            const existing = toolCallMap.get(tc.index) ?? { id: '', name: '', args: '' };
            toolCallMap.set(tc.index, {
              id: tc.id ?? existing.id,
              name: tc.function?.name ?? existing.name,
              args: existing.args + (tc.function?.arguments ?? ''),
            });
          }
        }

        const toolCalls: ToolCall[] = [...toolCallMap.entries()]
          .sort(([a], [b]) => a - b)
          .map(([, tc]) => ({
            id: tc.id,
            type: 'function' as const,
            function: { name: tc.name, arguments: tc.args },
          }));

        return { content, toolCalls };
      }

      try {
        for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
          const { content, toolCalls } = await streamTurn(true);

          // No tools requested → the model has given its final answer.
          if (toolCalls.length === 0) {
            controller.close();
            return;
          }

          // Parse once up front: args feed both the status label and the tool call.
          const calls = toolCalls.map((tc) => ({ tc, parsed: parseToolArgs(tc.function.arguments) }));

          const labels = calls.map(({ tc, parsed }) =>
            describeToolCall(tc.function.name, parsed.ok ? parsed.args : {})
          );
          controller.enqueue(sseStatus(encoder, [...new Set(labels)].join(' · ')));

          // A summary and an order in the same round would skip the user's "yes".
          const showsSummary = calls.some(({ tc }) => tc.function.name === ORDER_SUMMARY_TOOL);
          let confirmation: OrderConfirmation | null = null;

          const toolResults = await Promise.all(
            calls.map(async ({ tc, parsed }) => {
              const name = tc.function.name;
              let result: string;
              if (!parsed.ok) {
                result =
                  `Error: arguments for ${name} were not valid (${parsed.error}). ` +
                  'Call the tool again with a valid JSON object.';
              } else if (name === ORDER_SUMMARY_TOOL) {
                const summary = buildOrderConfirmation(parsed.args, request.cart);
                if (summary.ok) confirmation = summary.confirmation;
                result = summary.toolResult;
              } else if (name === 'kapruka_create_order' && showsSummary) {
                result =
                  'Error: order not created. The user has not confirmed the summary yet — ' +
                  'wait for their explicit yes.';
              } else {
                result = await executeTool(name, parsed.args);
              }
              return { role: 'tool' as const, tool_call_id: tc.id, content: result };
            })
          );

          // Emit products from any search tool call
          toolCalls.forEach((tc, i) => {
            if (tc.function.name !== 'kapruka_search_products') return;
            try {
              const parsed = JSON.parse(toolResults[i].content) as { results?: unknown[] };
              if (parsed.results?.length) {
                controller.enqueue(sseProducts(encoder, parsed.results));
              }
            } catch {
              // not JSON — skip
            }
          });

          // Emit the confirmation card (the latest valid summary of this round)
          if (confirmation) controller.enqueue(sseConfirm(encoder, confirmation));

          // Emit a payment card for any successfully created order
          toolCalls.forEach((tc, i) => {
            if (tc.function.name !== 'kapruka_create_order') return;
            const order = toOrderSummary(toolResults[i].content);
            if (order) controller.enqueue(sseOrder(encoder, order));
          });

          // Feed this round back so the next turn can build on the results.
          messages.push(
            { role: 'assistant', content: content || null, tool_calls: toolCalls },
            ...toolResults
          );

          // Tools are done; the model is now reading their results.
          controller.enqueue(sseStatus(encoder, '💭 Reviewing results…'));
        }

        // Round limit reached — force a text-only answer from what we have.
        await streamTurn(false);
        controller.close();
      } catch (err) {
        // Full details for the developer; a safe, friendly message for the user.
        console.error('[agent] run failed:', err);
        controller.enqueue(sseError(encoder, FRIENDLY_SERVER_ERROR));
        controller.close();
      }
    },
  });
}
