import { inputLimit } from "@/application/conversation/use-cases/respondToUser";
import { useContext } from "react";
import { respondToPreset } from "@/application/conversation/use-cases/respondToPreset";
import { appendMessage } from "@/domain/conversation/Conversation";
import { ConversationContext } from "./ConversationProvider";

export function useConversation() {
  const context = useContext(ConversationContext);
  if (!context) throw new Error("ConversationProvider is missing");
  const { history, setHistory, preset, contents, startRequest, finishRequest, pending } = context;

  function selectPreset() {
    if (pending) return;
    setHistory(previous => {
      const next = appendMessage(previous, { role: "user", kind: "text", text: preset.label });
      return appendMessage(next, respondToPreset(preset, contents));
    });
  }

  async function send(value: string) {
    const text = value.trim();
    if (pending || !text || value.length > inputLimit) return;
    if (text === preset.label) return selectPreset();

    const turns = startRequest();
    if (!turns) return;
    let success = false;
    setHistory(previous => appendMessage(previous, { role: "user", kind: "text", text }));
    let answer = "うまくお返事できなかったみたい。もう一度送ってみてね。";
    try {
      const response = await fetch("/api/conversation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, history: turns }),
        signal: AbortSignal.timeout(35000),
      });
      if (response.status === 429) {
        answer = "少し時間をおいてから、もう一度送ってみてね。";
      } else if (response.ok) {
        const { reply } = await response.json();
        if (reply?.kind === "text" && typeof reply.text === "string" && reply.text.trim()) {
          answer = reply.text;
          success = true;
        }
      }
    } catch {
      // Keep the local fallback and leave the last successful turns intact.
    } finally {
      setHistory(previous => appendMessage(previous, { role: "poyon", kind: "text", text: answer }));
      finishRequest(success ? { user: text, poyon: answer } : undefined);
    }
  }

  return { history, label: preset.label, selectPreset, send, pending };
}
