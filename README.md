# KapruQ — your Sri Lankan shopping concierge

KapruQ is a conversational shopping assistant for [Kapruka](https://www.kapruka.com), Sri Lanka's largest e-commerce platform. Instead of a search box, you just say what you need — *"I forgot my wife's birthday 😅"* or *"a cake to Kandy tomorrow"* — and KapruQ finds products, checks delivery, and walks you through checkout to a payment link, all in one conversation.

Built for the **Kapruka Agent Challenge 2026**.

<!-- TODO: add a screenshot or demo GIF here, e.g. ![KapruQ demo](docs/demo.gif) -->

---

## Features

- **Conversational shopping** — an AI agent searches Kapruka's live catalogue and recommends products; results appear as swipeable product cards right under the reply that found them, with one-tap *Add* (and *See similar* for out-of-stock items).
- **Multi-step reasoning** — the agent chains tool calls in one reply (e.g. look up the city → check delivery → summarise), up to a safe limit.
- **Conversational checkout** — click *Checkout* and the agent collects recipient and delivery details, verifies the city and delivery date, shows an **order confirmation card** (items, recipient, address, date, totals) with *Yes, place order* / *Edit details* buttons, and **only places the order after you explicitly say "yes"**.
- **Payment card** — a created order appears as a card with the totals, a live 60-minute countdown and a *Pay now* button; it switches to an "expired" state when the link runs out.
- **Live progress** — while the agent works you see what it's doing (*"🚚 Checking delivery to Kandy…"*), not a frozen screen.
- **Typo-tolerant cities** — misspelled cities (*"kandi"*, *"colmbo"*) are corrected and retried before asking you.
- **Survives refreshes** — cart, conversation and products are saved in the browser; *New chat* clears the conversation but keeps your cart.
- **Friendly failures** — network drops, server errors and rate limits show a clear message with *Try again*, never raw technical errors.

## How it works

```
Browser                                    Server (/api/chat)                      Kapruka
───────────────────────────                ─────────────────────────────           ─────────────
Chat UI ── message + history + cart ──►    rate limit · size cap · Zod
                                           agent loop (OpenAI function calling)
                                             ├─ model asks for tools ──────────►   MCP server
                                             ├─ results fed back, next round ◄──   (mcp.kapruka.com)
                                             └─ ... until a final answer (max 5 rounds)
        ◄── server-sent events ───────
            text      → streamed reply
            products  → product cards in the chat
            status    → "Checking delivery…"
            confirm   → order confirmation card
            order     → payment card
            error     → friendly error + retry
```

1. Every message is sent to `/api/chat` together with the recent conversation and the current cart.
2. The agent (`src/lib/ai/agent.ts`) runs a bounded loop: the model may call Kapruka tools, sees their results, and continues until it can answer.
3. Kapruka tools are reached through Kapruka's **MCP server** (JSON-RPC over HTTP, `src/lib/mcp/client.ts`).
4. Everything streams back to the browser as typed events, so text, products, progress and the payment card update live.

### Kapruka tools available to the agent

| Tool | What it does |
| --- | --- |
| `kapruka_search_products` | Search the catalogue (query, category, price range, stock, sort) |
| `kapruka_get_product` | Full details for a product: variants, images, shipping |
| `kapruka_list_categories` | Browse product categories |
| `kapruka_list_delivery_cities` | Find valid Sri Lankan delivery city names |
| `kapruka_check_delivery` | Delivery availability and fee for a city and date |
| `kapruka_create_order` | Create a guest-checkout order and return a payment link (expires in 60 min) |
| `kapruka_track_order` | Track an order by the number from the confirmation email |

Plus one **app tool**, handled by KapruQ itself: `show_order_summary` shows the order details as a confirmation card before ordering. The server validates its arguments and calculates the totals (using cart prices), so the card never relies on the model's arithmetic.

## Safety and reliability

- **Human confirmation before ordering** — the agent must show the order confirmation card and receive an explicit "yes" before calling `kapruka_create_order`. A summary and an order in the same agent round are rejected by the server.
- **Orders are only real once paid** — creating an order returns a payment link; nothing is charged or delivered unless the link is opened and paid.
- **Validated input** — requests to `/api/chat` are checked with Zod (message length, history size, cart limits) and capped at 64 KB.
- **Validated output** — order results are validated before the payment card is shown; payment links must be `https://`.
- **Robust agent loop** — malformed tool arguments are reported back to the model so it can correct itself; the loop stops after 5 tool rounds and still answers.
- **Rate limiting** — 10 requests/minute and 60/hour per client IP, with a friendly "please wait N seconds" message.
- **Timeouts** — 60 s for OpenAI calls and 30 s for each Kapruka call.
- **No leaked internals** — real errors are logged on the server; users only see friendly messages.
- **Correct dates** — "today" is computed per request in the `Asia/Colombo` timezone.

## Getting started

### Requirements

- Node.js **20.9 or newer**
- An **OpenAI API key**

### Setup

```bash
npm install
cp .env.example .env.local   # then fill in your values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — it redirects to the chat.

### Configuration

| Variable | Required | Description |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | Your OpenAI API key (server-side only, never sent to the browser) |
| `OPENAI_MODEL` | No | Chat model with function-calling support. Defaults to `gpt-4o-mini` |

The Kapruka MCP server needs no key. Limits such as the rate limit and history size are constants in `src/lib/rate-limit.ts` and `src/lib/chat-limits.ts`.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | Lint the project |

## Project structure

```
src/
├── app/
│   ├── api/chat/route.ts     # The only API endpoint: limits, validation, streams the agent
│   └── chat/page.tsx         # The app page (/ redirects here)
├── components/
│   ├── chat/                 # Chat panel, messages, input, category cards, quick replies, confirmation + payment cards
│   ├── cart/                 # Cart sheet/drawer, items, checkout button, toast
│   ├── products/             # Product cards, carousel, loading skeletons
│   └── layout/               # App shell, top bar, offline banner
├── context/                  # ShoppingProvider — shared app state
├── hooks/                    # useChat (streaming), useCart, useSession, usePersistentState, useOnlineStatus
├── lib/
│   ├── ai/agent.ts           # Agent loop, tool definitions, SSE events
│   ├── ai/prompts.ts         # System prompt (rules, checkout flow, today's date)
│   ├── mcp/client.ts         # Kapruka MCP client
│   ├── rate-limit.ts         # In-memory sliding-window rate limiter
│   ├── chat-limits.ts        # Limits shared by client and server
│   └── storage.ts            # Safe localStorage helpers
└── types/                    # Shared TypeScript types
```

## Tech stack

[Next.js 16](https://nextjs.org) (App Router) · React 19 · TypeScript · Tailwind CSS v4 · [OpenAI](https://platform.openai.com) function calling · [Kapruka MCP](https://mcp.kapruka.com/mcp) · Zod · react-markdown · Lucide icons

## Limitations and privacy

- **Rate limits are per server instance.** They fully protect a single long-running server; on serverless hosts, also enable the platform's rate limiting or firewall.
- **Conversations are stored in your browser** (localStorage), including delivery details you type during checkout. Use *New chat* to clear them, especially on a shared device. Nothing is stored on the server.
- **The payment link is created by Kapruka** and expires after 60 minutes; KapruQ cannot see whether it was paid, so the cart is not cleared automatically.
- **Answers come from an AI model.** Product data, prices and delivery information come from Kapruka's live tools, but always check the order summary before confirming.
