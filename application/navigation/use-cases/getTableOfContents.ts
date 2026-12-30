import type { TableOfContentsItem } from "@/domain/conversation/Message";

export function getTableOfContents(contents: readonly TableOfContentsItem[]) {
  return contents.map(({ title, href }) => ({ title, href }));
}
