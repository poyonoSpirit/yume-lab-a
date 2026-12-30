import Link from "next/link";
import type { TableOfContentsItem } from "@/domain/conversation/Message";

export default function TableOfContents({ items }: { items: readonly TableOfContentsItem[] }) {
  return (
    <>
      <strong>目次</strong>
      <ul>
        {items.map(({ title, href }) => <li key={href}><Link href={href} scroll={false} prefetch={false}>{title}</Link></li>)}
      </ul>
    </>
  );
}
