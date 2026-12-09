import { NextRequest } from 'next/server';
import { z } from 'zod';
import { runAgentStream } from '@/lib/ai/agent';
import { checkRateLimit, getClientKey } from '@/lib/rate-limit';
import {
  MAX_HISTORY_CONTENT_LENGTH,
  MAX_HISTORY_MESSAGES,
  MAX_MESSAGE_LENGTH,
} from '@/lib/chat-limits';

/**
 * Max seconds this route may run, including the streamed reply. A checkout can take
 * several agent rounds (OpenAI + Kapruka each), so allow the full 300 s — the Vercel
 * Hobby maximum and its Fluid-compute default — rather than relying on project settings.
 */
export const maxDuration = 300;

/** Generous for 50 stored messages + cart, far below anything abusive. */
const MAX_BODY_BYTES = 64 * 1024;

const ChatRequestSchema = z.object({
  message: z.string().min(1).max(MAX_MESSAGE_LENGTH),
  sessionId: z.uuid(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        // Assistant replies can be longer than user messages, but still bounded.
        content: z.string().max(MAX_HISTORY_CONTENT_LENGTH),
      })
    )
    .max(100)
    .optional(),
  // Mirrors kapruka_create_order limits: 1–30 lines; quantity 1–99.
  cart: z
    .array(
      z.object({
        product_id: z.string().min(1).max(100),
        name: z.string().max(300),
        quantity: z.number().int().min(1).max(99),
        price: z.number().nonnegative(),
      })
    )
    .max(30)
    .optional(),
});

function jsonError(error: string, status: number, headers?: HeadersInit) {
  return Response.json({ error }, { status, headers });
}

export async function POST(request: NextRequest) {
  // 1. Rate limit first — every request below this line costs OpenAI + Kapruka calls.
  const limit = checkRateLimit(getClientKey(request));
  if (limit.limited) {
    return jsonError('Too many requests', 429, {
      'Retry-After': String(limit.retryAfterSeconds),
    });
  }

  // 2. Only JSON, and only small bodies.
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return jsonError('Content-Type must be application/json', 415);
  }
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > MAX_BODY_BYTES) return jsonError('Request too large', 413);

  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
    return jsonError('Request too large', 413);
  }

  // 3. Validate shape and limits.
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError('Invalid request', 400);
  }
  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) return jsonError('Invalid request', 400);

  // 4. Only recent history reaches the model (token cost + context size).
  const { history, ...rest } = parsed.data;
  const stream = runAgentStream({ ...rest, history: history?.slice(-MAX_HISTORY_MESSAGES) });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}
