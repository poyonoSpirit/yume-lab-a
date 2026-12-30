import { conversation } from "@/config/conversation.config";
import { contents } from "@/config/content.config";
import ConversationProvider from "@/presentation/conversation/ConversationProvider";
import type { ReactNode } from "react";
import "./globals.css";

export default function RootLayout({
  children,
  overlay,
}: {
  children: ReactNode;
  overlay: ReactNode;
}) {
  return (
    <html lang="ja">
      <body>
        <ConversationProvider {...conversation} contents={contents}>
          {children}
          {overlay}
        </ConversationProvider>
      </body>
    </html>
  );
}
