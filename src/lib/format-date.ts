/** Calendar-day comparison in the user's local time zone. */
export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * When a chat message was sent. Today's messages show only the time (a "Today" divider
 * above them gives the day); older ones add the day:
 * "10:42 AM" · "Yesterday, 10:42 AM" · "9 Dec, 10:42 AM" · "9 Dec 2025, 10:42 AM".
 * Uses the browser's locale (messages only render in the browser, after loading).
 */
export function formatMessageTime(date: Date, now: Date = new Date()): string {
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(date, now)) return time;

  let day: string;
  if (isSameDay(date, yesterday)) day = 'Yesterday';
  else
    day = date.toLocaleDateString([], {
      day: 'numeric',
      month: 'short',
      // The year only when it isn't this year, to keep recent dates short.
      ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
    });

  return `${day}, ${time}`;
}

/** Full date and time, e.g. for a tooltip: "Monday, 9 December 2026 at 10:42". */
export function formatFullDateTime(date: Date): string {
  return date.toLocaleString([], { dateStyle: 'full', timeStyle: 'short' });
}
