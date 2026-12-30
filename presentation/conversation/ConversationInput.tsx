import { useContext, useLayoutEffect, useRef, useState } from "react";
import { inputLimit } from "@/application/conversation/use-cases/respondToUser";
import styles from "./Conversation.module.css";

import { ConversationContext } from "./ConversationProvider";

export default function ConversationInput({ pending, send }: {
  pending: boolean;
  send: (value: string) => void;
}) {
  const ready = useContext(ConversationContext)?.ready;
  const enabled = ready && process.env.NODE_ENV === "development";
  const [value, setValue] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const submitted = useRef(false);
  const composing = useRef(false);
  const tooLong = value.length > inputLimit;
  const blocked = !enabled || pending || tooLong || !value.trim();

  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    function fit() {
      if (!el) return;
      el.style.height = "auto";
      el.style.height = el.scrollHeight + "px";
    }
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value]);

  return (
    <form className={styles.composer} onSubmit={event => {
      event.preventDefault();
      if (blocked || composing.current || submitted.current) return;
      submitted.current = true;
      send(value);
      setValue("");
      field.current?.focus();
    }}>
      {tooLong && <span role="alert">{inputLimit}文字以内で入力してください</span>}
      <div className={styles.inputFrame}>
        <textarea ref={field} rows={1} className={styles.input} disabled={!enabled}
          aria-label="自由入力" aria-invalid={tooLong} value={value}
          placeholder={enabled ? "気軽に話しかけてみてね" : "自由入力は準備中です"}
          onChange={event => { submitted.current = false; setValue(event.target.value); }}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={() => { composing.current = false; }}
          onKeyDown={event => {
            if (event.key !== "Enter" || event.shiftKey || composing.current ||
              event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
            event.preventDefault();
            if (!event.repeat) event.currentTarget.form?.requestSubmit();
          }} />
        {enabled && <button aria-label="送信" disabled={blocked} type="submit">↑</button>}
      </div>
    </form>
  );
}
