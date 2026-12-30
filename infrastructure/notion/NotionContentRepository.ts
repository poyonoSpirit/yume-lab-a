import "server-only";
import type { ContentRepository } from "@/application/content/ports/ContentRepository";
import { notionClient } from "./notionClient";
import { toContent } from "./notionMapper";

export function notionContentRepository(settings: {
  token: string; version: string; pageId: string;
}): ContentRepository {
  const client = notionClient(settings);
  return {
    async readWhatsNew() {
      return toContent(await client.readPage(settings.pageId));
    },
  };
}
