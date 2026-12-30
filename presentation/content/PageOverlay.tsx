"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import styles from "./PageOverlay.module.css";

export default function PageOverlay({ children, intercepted = false }: {
  children: ReactNode; intercepted?: boolean;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  function close() {
    if (intercepted) router.back();
    else router.replace("/");
  }

  useLayoutEffect(() => {
    const element = dialog.current!;
    const previous = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (intercepted && previous instanceof HTMLElement) {
        requestAnimationFrame(() => previous.focus({ preventScroll: true }));
      }
    };
  }, [intercepted]);

  return (
    <dialog ref={dialog} className={styles.overlay} aria-label="What’s New"
      onCancel={event => { event.preventDefault(); close(); }}>
      <button className={styles.close} type="button" onClick={close} aria-label="閉じる">×</button>
      <div className={styles.scroll} tabIndex={0}>{children}</div>
    </dialog>
  );
}
