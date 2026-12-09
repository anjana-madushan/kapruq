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

/** One line of an order summary; prices come from the cart where possible. */
export interface ConfirmationItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  icingText?: string;
}

/**
 * The order details the agent asks the user to confirm before creating the order.
 * Totals are calculated by the server, never by the model.
 */
export interface OrderConfirmation {
  items: ConfirmationItem[];
  recipient: { name: string; phone: string };
  delivery: { address: string; city: string; date: string; instructions?: string };
  sender: { name: string; anonymous: boolean };
  giftMessage?: string;
  currency: 'LKR';
  itemsTotal: number;
  deliveryFee: number;
  grandTotal: number;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  order?: OrderSummary;
  /** Order details waiting for the user's "yes" (shown as a confirmation card). */
  confirmation?: OrderConfirmation;
  /** Products found by this reply's searches, shown as cards under the message. */
  products?: Product[];
  /** Set when the reply failed: a user-facing reason. Error replies are never sent to the model. */
  error?: string;
}
