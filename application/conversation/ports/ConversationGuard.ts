import type { Usage } from "./ConversationGateway";

export type Reservation = { settle(usage: Usage): Promise<void> };

export type ConversationGuard = {
  reserve(): Promise<Reservation | "limited" | "unavailable">;
};
