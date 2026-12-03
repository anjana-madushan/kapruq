// Limits shared by the chat UI and /api/chat, so the client never sends what the server rejects.

/** Max characters in a single user message. */
export const MAX_MESSAGE_LENGTH = 2000;

/** Only the most recent messages are sent to the model (cost + context-size guard). */
export const MAX_HISTORY_MESSAGES = 30;
