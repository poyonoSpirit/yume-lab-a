import { useContext } from "react";
import { respondToPreset } from "@/application/conversation/use-cases/respondToPreset";
import { appendMessage } from "@/domain/conversation/Conversation";
import { ConversationContext } from "./ConversationProvider";

export function useConversation() {
  const context = useContext(ConversationContext);
  if (!context) throw new Error("ConversationProvider is missing");
  const { history, setHistory, preset, contents } = context;

  function selectPreset() {
    setHistory(previous => {
      const next = appendMessage(previous, { role: "user", kind: "text", text: preset.label });
      return appendMessage(next, respondToPreset(preset, contents));
    });
  }

  return { history, label: preset.label, selectPreset };
}
