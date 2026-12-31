import type { Conversation } from "@/domain/conversation/Conversation";
import ConversationBubble from "./ConversationBubble";
import { useConversationScroll } from "./useConversationScroll";
import styles from "./Conversation.module.css";

export default function ConversationHistory({ history, pending }: { history: Conversation; pending: boolean }) {
  const scroll = useConversationScroll(history.length, pending);
  return (
    <div {...scroll} role="log" aria-label="会話履歴" tabIndex={0} className={styles.history}>
      <div className={styles.messages}>
        {history.map(message => <ConversationBubble key={message.id} message={message} />)}
        <div aria-hidden={!pending} role="status" aria-label="回答を待っています" className={styles.waiting}>
          <ConversationBubble message={{ id: -1, role: "poyon", kind: "text", text: "・・・" }} />
        </div>
      </div>
    </div>
  );
}
