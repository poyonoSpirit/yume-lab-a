import type { Message, Reply } from "./Message";

export type Conversation = readonly Message[];

export function startConversation(greeting: string): Conversation {
  return [{ id: 0, role: "poyon", kind: "text", text: greeting }];
}

// IDs follow the append-only history, including when React batches clicks.
export function appendMessage(
  history: Conversation,
  message: Reply | { role: "user"; kind: "text"; text: string },
): Conversation {
  return [...history, { ...message, id: history.length }];
}
