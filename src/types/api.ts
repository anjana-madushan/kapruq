/** Cart line sent with each chat request so the agent can check out the UI cart. */
export interface ChatCartItem {
  product_id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface ChatRequest {
  message: string;
  sessionId: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  cart?: ChatCartItem[];
}
