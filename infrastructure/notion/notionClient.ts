import "server-only";

export type Block = {
  type: string;
  value: Record<string, unknown>;
  children: Block[];
};

export class NotionError extends Error {
  constructor(readonly status: number) {
    super("Notion request failed");
  }
}

export function notionClient({ token, version }: { token: string; version: string }) {
  async function readPage(pageId: string) {
    const signal = AbortSignal.timeout(10_000);

    async function children(id: string, depth: number): Promise<Block[]> {
      if (depth > 30 || !/^[a-f0-9-]{32,36}$/i.test(id)) throw new NotionError(0);
      const url = new URL(`https://api.notion.com/v1/blocks/${id}/children`);
      const blocks: Block[] = [];
      for (;;) {
        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${token}`, "Notion-Version": version },
          cache: "no-store", redirect: "error", signal,
        });
        if (!response.ok) throw new NotionError(response.status);
        const page = await response.json();
        if (!Array.isArray(page.results)) throw new NotionError(0);
        for (const block of page.results) {
          const { type, has_children } = block;
          if (typeof type !== "string") throw new NotionError(0);
          const nested = has_children && [
            "paragraph", "bulleted_list_item", "numbered_list_item",
            "heading_1", "heading_2", "heading_3",
          ].includes(type);
          blocks.push({
            type, value: block[type],
            children: nested ? await children(block.id, depth + 1) : [],
          });
        }
        if (!page.has_more) return blocks;
        if (!page.next_cursor) throw new NotionError(0);
        url.searchParams.set("start_cursor", page.next_cursor);
      }
    }
    return children(pageId, 0);
  }
  return { readPage };
}
