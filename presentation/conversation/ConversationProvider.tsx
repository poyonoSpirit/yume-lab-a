"use client";

import { createContext, useRef, useState, type ReactNode } from "react";
import { startConversation, type Conversation } from "@/domain/conversation/Conversation";
import type { PresetRequest, TableOfContentsItem } from "@/domain/conversation/Message";

import { recentTurns } from "@/application/conversation/use-cases/respondToUser";
import type { Turn } from "@/application/conversation/ports/ConversationGateway";

type Settings = {
  preset: PresetRequest & { label: string };
  contents: readonly TableOfContentsItem[];
};

export const ConversationContext = createContext<(Settings & {
  ready: boolean;
  startRequest: () => Turn[] | null;
  finishRequest: (turn?: Turn) => void;
  pending: boolean;
  history: Conversation;
  setHistory: (update: (previous: Conversation) => Conversation) => void;
}) | null>(null);

export default function ConversationProvider({
  children, greeting, enabled, preset, contents,
}: Settings & { children: ReactNode; enabled: boolean; greeting?: string }) {
  const session = useRef<{ turns: Turn[]; busy: boolean }>({ turns: [], busy: false });
  const [pending, setPending] = useState(false);
  const [history, setHistory] = useState(() => startConversation(greeting ?? "会話の人格設定が未同期です。"));

  function startRequest() {
    if (session.current.busy) return null;
    session.current.busy = true;
    setPending(true);
    return session.current.turns;
  }

  function finishRequest(turn?: Turn) {
    if (turn) session.current.turns = recentTurns([...session.current.turns, turn]);
    session.current.busy = false;
    setPending(false);
  }

  return (
    <ConversationContext.Provider value={{ ready: enabled && !!greeting, startRequest, finishRequest, pending, history, setHistory, preset, contents }}>
      {children}
    </ConversationContext.Provider>
  );
}
