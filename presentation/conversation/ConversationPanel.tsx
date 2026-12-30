"use client";

import ConversationHistory from "./ConversationHistory";
import ConversationInput from "./ConversationInput";
import PresetMenu from "./PresetMenu";
import { useConversation } from "./useConversation";
import styles from "./Conversation.module.css";

export default function ConversationPanel() {
  const { history, label, selectPreset, send, pending } = useConversation();
  return (
    <section className={styles.panel} aria-label="ぽよんツインとの会話">
      <ConversationHistory pending={pending} history={history} />
      <div className={styles.controls}>
        <PresetMenu disabled={pending} label={label} onSelect={selectPreset} />
        <ConversationInput pending={pending} send={send} />
      </div>
    </section>
  );
}
