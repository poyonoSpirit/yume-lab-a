export type Turn = { user: string; poyon: string };
export type FreeInput = { text: string; history: Turn[] };
export type Failure = "failed" | "limited" | "timeout" | "unavailable";

export type Usage = { input: number; output: number };

export interface ConversationGateway {
  generateReply(input: FreeInput): Promise<{ text: string; usage?: Usage } | { error: Failure }>;
}
