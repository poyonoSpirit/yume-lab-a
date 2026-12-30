import { useLayoutEffect, useRef } from "react";

export function useConversationScroll(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const following = useRef(true);

  function onScroll() {
    const el = ref.current;
    if (el) following.current = el.scrollHeight - el.clientHeight - el.scrollTop <= 2;
  }

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && following.current) el.scrollTop = el.scrollHeight;
  }, [count]);

  return { ref, onScroll };
}
