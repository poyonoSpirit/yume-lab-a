import type { Message } from "@/domain/conversation/Message";
import TableOfContents from "@/presentation/navigation/TableOfContents";
import styles from "./Conversation.module.css";

// Match the artwork's viewBox before stretching the outer frame to the text.
const frames = {
  contents: { number: 1, width: 180.43, height: 114.03 },
  short: { number: 2, width: 160.71, height: 115.72 },
  long: { number: 8, width: 174.54, height: 111.35 },
};

export default function ConversationBubble({ message }: { message: Message }) {
  const multiline = message.kind === "text" && (message.text.length > 60 || message.text.split("\n").length > 2);
  const frame = message.kind === "table-of-contents"
    ? frames.contents
    : message.text.length > 16 ? frames.long : frames.short;
  const { number, width, height } = frame;

  return (
    <div className={styles.bubble} data-role={message.role} data-multiline={multiline}>
      {!multiline && <svg className={styles.frame} aria-hidden="true"
        viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <image href={`/bubbles/bubble_${number}.svg`} width={width} height={height} />
      </svg>}
      <span className={styles.speaker}>{message.role === "user" ? "あなた" : "ぽよんツイン"}：</span>
      {message.kind === "text" ? message.text : <TableOfContents items={message.items} />}
    </div>
  );
}
