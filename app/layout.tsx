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
        {children}
        {overlay}
      </body>
    </html>
  );
}
