import { useLayoutEffect, useRef } from "react";

export function useConversationScroll(count: number, pending: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const following = useRef(true);

  function onScroll() {
    const el = ref.current;
    if (el) following.current = el.scrollHeight - el.clientHeight - el.scrollTop <= 2;
  }

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    function follow() {
      if (el && following.current) el.scrollTop = el.scrollHeight;
    }
    follow();
    const observer = new ResizeObserver(follow);
    observer.observe(el);
    return () => observer.disconnect();
  }, [count, pending]);

  return { ref, onScroll };
}
