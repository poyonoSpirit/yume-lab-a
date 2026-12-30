"use client";

import ConversationHistory from "./ConversationHistory";
import ConversationInput from "./ConversationInput";
import PresetMenu from "./PresetMenu";
import { useConversation } from "./useConversation";
import styles from "./Conversation.module.css";

export default function ConversationPanel() {
  const { history, label, selectPreset } = useConversation();
  return (
    <section className={styles.panel} aria-label="ぽよんツインとの会話">
      <ConversationHistory history={history} />
      <div className={styles.controls}>
        <PresetMenu label={label} onSelect={selectPreset} />
        <ConversationInput />
      </div>
    </section>
  );
}
