import type { ContentRepository } from "../ports/ContentRepository";
import type { Content } from "@/domain/content/Content";

function hasText(block: Content): boolean {
  return block.runs.some(run => run.text.trim()) || block.children.some(hasText);
}

export async function getWhatsNew(repository: ContentRepository) {
  const blocks = await repository.readWhatsNew();
  return blocks.some(hasText) ? blocks : [];
}
