import type { TableOfContentsItem } from "@/domain/conversation/Message";

export default function TableOfContents({ items }: { items: readonly TableOfContentsItem[] }) {
  return (
    <>
      <strong>目次</strong>
      <ul>
        {items.map(({ title }) => <li key={title}>{title}</li>)}
      </ul>
    </>
  );
}
