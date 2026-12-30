import type { Conversation } from "@/domain/conversation/Conversation";
import ConversationBubble from "./ConversationBubble";
import { useConversationScroll } from "./useConversationScroll";
import styles from "./Conversation.module.css";

export default function ConversationHistory({ history }: { history: Conversation }) {
  const scroll = useConversationScroll(history.length);
  return (
    <div {...scroll} role="log" aria-label="会話履歴" tabIndex={0} className={styles.history}>
      {history.map(message => <ConversationBubble key={message.id} message={message} />)}
    </div>
  );
}
