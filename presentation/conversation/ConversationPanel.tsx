"use client";

import { useLayoutEffect, useRef } from "react";
import ConversationHistory from "./ConversationHistory";
import ConversationInput from "./ConversationInput";
import PresetMenu from "./PresetMenu";
import { useConversation } from "./useConversation";
import styles from "./Conversation.module.css";

export default function ConversationPanel() {
  const { history, label, selectPreset, send, pending } = useConversation();
  const panel = useRef<HTMLElement>(null);

  // On mobile the keyboard can shrink only the visual viewport.
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const element = panel.current;
    if (!viewport || !element) return;
    function resize() {
      if (!viewport || !element) return;
      element.style.height = viewport.scale === 1 ? viewport.height + "px" : "";
      element.style.top = viewport.scale === 1 ? viewport.offsetTop + "px" : "";
    }
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, []);

  return (
    <section ref={panel} className={styles.panel} aria-label="AIとの会話">
      <ConversationHistory pending={pending} history={history} />
      <div className={styles.cloudDock}>
        <div className={styles.controls}>
          <PresetMenu disabled={pending} label={label} onSelect={selectPreset} />
          <ConversationInput pending={pending} send={send} />
        </div>
      </div>
    </section>
  );
}
