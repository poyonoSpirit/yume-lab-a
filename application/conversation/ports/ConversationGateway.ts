export type Turn = { user: string; poyon: string };
export type FreeInput = { text: string; history: Turn[] };
export type Failure = "failed" | "limited" | "timeout" | "unavailable";

export interface ConversationGateway {
  generateReply(input: FreeInput): Promise<{ text: string } | { error: Failure }>;
}
