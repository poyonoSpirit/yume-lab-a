import type { ConversationGateway, FreeInput, Turn } from "../ports/ConversationGateway";
import type { Reply } from "@/domain/conversation/Message";
import type { ConversationGuard } from "../ports/ConversationGuard";
import { limits } from "../../../domain/conversation/limits.ts";

export const inputLimit = limits.input;
const historyLimit: number = limits.history;
const turnLimit = limits.turns;

export function recentTurns(turns: Turn[]) {
  let remaining = historyLimit;
  let start = turns.length;
  while (start > 0 && turns.length - start < turnLimit) {
    const { user, poyon } = turns[start - 1];
    remaining -= user.length + poyon.length;
    if (remaining < 0) break;
    start--;
  }
  return turns.slice(start);
}

function validText(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.length <= limit && !!value.trim();
}

function validInput(value: unknown, preset: string): value is FreeInput {
  if (!value || typeof value !== "object" || Object.keys(value).length !== 2
    || !("text" in value) || !validText(value.text, inputLimit) || value.text.trim() === preset
    || !("history" in value) || !Array.isArray(value.history) || value.history.length > turnLimit) return false;
  let remaining = historyLimit;
  for (const turn of value.history) {
    if (!turn || typeof turn !== "object" || Object.keys(turn).length !== 2
      || !validText(turn.user, inputLimit) || turn.user.trim() === preset
      || !validText(turn.poyon, historyLimit)) return false;
    remaining -= turn.user.length + turn.poyon.length;
  }
  return remaining >= 0;
}

export async function respondToUser(
  value: unknown, preset: string, gateway: ConversationGateway, guard: ConversationGuard,
) {
  if (!validInput(value, preset)) return { error: "invalid" } as const;
  const decision = await guard.reserve().catch(() => "unavailable" as const);
  if (typeof decision === "string") return { error: decision === "limited" ? "limited" : "unavailable" } as const;
  const result = await gateway.generateReply({ text: value.text.trim(), history: value.history });
  if ("error" in result) return result;
  // A failed settlement leaves the full reservation charged. Never retry generation.
  if (result.usage) await decision.settle(result.usage).catch(() => undefined);
  const reply: Reply = { role: "poyon", kind: "text", text: result.text };
  return { reply };
}
