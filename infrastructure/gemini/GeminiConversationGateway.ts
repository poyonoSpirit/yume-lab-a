import type { ConversationGateway } from "@/application/conversation/ports/ConversationGateway";
import { generateText } from "./geminiClient";

export const geminiConversationGateway: ConversationGateway = {
  generateReply({ history, text }) {
    return generateText([
      ...history.flatMap(({ user, poyon }) => [
        { role: "user", parts: [{ text: user }] },
        { role: "model", parts: [{ text: poyon }] },
      ]),
      { role: "user", parts: [{ text }] },
    ]);
  },
};
