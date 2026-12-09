import type { OrderConfirmation } from '@/types/chat';

/** Messages the confirmation card's buttons send (typing them works the same way). */
export const CONFIRM_ORDER_MESSAGE = 'Yes, place the order.';
export const EDIT_ORDER_MESSAGE = "I'd like to change some details before ordering.";

/** "2026-12-12" → "Sat, 12 Dec 2026". Falls back to the raw text if it isn't a date. */
export function formatDeliveryDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Plain-text version of a confirmation card. The chat history sent to the model is text
 * only, so this is how the model still knows exactly what the user said "yes" to.
 */
export function confirmationToText(c: OrderConfirmation): string {
  const lines = [
    '[Order summary shown to the user as a confirmation card]',
    'Items:',
    ...c.items.map(
      (i) =>
        `- ${i.name} (product_id: ${i.productId}) × ${i.quantity} — ${c.currency} ${i.lineTotal.toLocaleString()}` +
        (i.icingText ? ` — icing: "${i.icingText}"` : '')
    ),
    `Recipient: ${c.recipient.name}, ${c.recipient.phone}`,
    `Delivery: ${c.delivery.address}, ${c.delivery.city} on ${c.delivery.date}` +
      (c.delivery.instructions ? ` (instructions: ${c.delivery.instructions})` : ''),
    `Sender: ${c.sender.name}${c.sender.anonymous ? ' (anonymous)' : ''}`,
  ];
  if (c.giftMessage) lines.push(`Gift message: "${c.giftMessage}"`);
  lines.push(
    `Items total: ${c.currency} ${c.itemsTotal.toLocaleString()}`,
    `Delivery fee: ${c.currency} ${c.deliveryFee.toLocaleString()}`,
    `Total: ${c.currency} ${c.grandTotal.toLocaleString()}`
  );
  return lines.join('\n');
}
