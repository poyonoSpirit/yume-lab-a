import styles from "./Conversation.module.css";

export default function ConversationInput() {
  return (
    <input className={styles.input} disabled aria-label="自由入力（準備中）"
      placeholder="自由入力は準備中です" />
  );
}
