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
  order?: OrderSummary;
  /** Products found by this reply's searches, shown as cards under the message. */
  products?: Product[];
  /** Set when the reply failed: a user-facing reason. Error replies are never sent to the model. */
  error?: string;
}
