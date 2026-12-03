import type { Product } from './product';

export type MessageRole = 'user' | 'assistant';

export interface OrderSummary {
  orderRef: string;
  checkoutUrl: string;
  expiresAt: string;
  currency: string;
  itemsTotal: number;
  deliveryFee: number;
  addonsTotal: number;
  grandTotal: number;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  products?: Product[];
  order?: OrderSummary;
  /** Set when the reply failed: a user-facing reason. Error replies are never sent to the model. */
  error?: string;
}

export interface ChatSession {
  id: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}
