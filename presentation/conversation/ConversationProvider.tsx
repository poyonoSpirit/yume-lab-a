"use client";

import { createContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { startConversation, type Conversation } from "@/domain/conversation/Conversation";
import type { PresetRequest, TableOfContentsItem } from "@/domain/conversation/Message";

type Settings = {
  preset: PresetRequest & { label: string };
  contents: readonly TableOfContentsItem[];
};

export const ConversationContext = createContext<(Settings & {
  history: Conversation;
  setHistory: Dispatch<SetStateAction<Conversation>>;
}) | null>(null);

export default function ConversationProvider({
  children, greeting, preset, contents,
}: Settings & { children: ReactNode; greeting: string }) {
  const [history, setHistory] = useState(() => startConversation(greeting));
  return (
    <ConversationContext.Provider value={{ history, setHistory, preset, contents }}>
      {children}
    </ConversationContext.Provider>
  );
}
