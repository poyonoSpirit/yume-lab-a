export type ConversationGuard = {
  reserve(): Promise<"allowed" | "limited" | "unavailable">;
};
