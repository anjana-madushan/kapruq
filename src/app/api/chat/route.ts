import { NextRequest } from 'next/server';
import { z } from 'zod';
import { runAgentStream } from '@/lib/ai/agent';

const ChatRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  sessionId: z.string().uuid(),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string() }))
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

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = ChatRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: 'Invalid request', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const stream = runAgentStream(parsed.data);

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}
