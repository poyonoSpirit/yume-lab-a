import type { Block, Snapshot } from "../../domain/ssot/FileSearch";
import { request } from "../persistence/syncRequest.ts";

const categories = ["Profile", "Works", "Philosophy", "Site Guide", "FAQ"];
const supported = new Set(["paragraph", "heading_1", "heading_2", "heading_3", "heading_4",
  "bulleted_list_item", "numbered_list_item", "quote", "callout", "toggle", "to_do", "code",
  "divider", "column_list", "column", "bookmark", "embed", "equation", "table", "table_row"]);

function idOf(value: string) {
  const id = value.replaceAll("-", "").toLowerCase();
  if (!/^[a-f0-9]{32}$/.test(id)) throw Error("invalid Notion ID");
  return id;
}

type Rich = { plain_text: string; href?: string };
function rich(values: Rich[], links = true) {
  return values.map(({ plain_text, href }) => {
    if (typeof plain_text !== "string") throw Error("invalid rich text");
    return links && href && /^https?:\/\//.test(href) ? `[${plain_text}](${href})` : plain_text;
  }).join("");
}

export async function readSSOT(root: string, token: string, version: string): Promise<Snapshot> {
  const snapshot: Snapshot = { pages: [], warnings: [] };
  const { found } = await readTree(root, token, version, snapshot);
  if (found.size !== categories.length) snapshot.warnings.push("missing category");
  return snapshot;
}

export async function readPersonaBlocks(root: string, token: string, version: string) {
  return (await readTree(root, token, version)).blocks;
}

async function readTree(root: string, token: string, version: string, snapshot?: Snapshot) {
  const found = new Set<string>();
  const visited = new Set<string>();
  async function get(path: string) {
    return request("Notion", async () => {
      const res = await fetch("https://api.notion.com/v1/" + path, {
        headers: { Authorization: "Bearer " + token, "Notion-Version": version },
        redirect: "error", signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw { status: res.status, retryAfter: Number(res.headers.get("retry-after")) * 1000 };
      return res.json();
    });
  }

  async function children(parent: string, category = "", depth = 0): Promise<Block[]> {
    if (depth > 80 || visited.has(parent)) throw Error("invalid Notion tree");
    visited.add(parent);
    const blocks: Block[] = [];
    const cursors = new Set<string>();
    let cursor = "";
    for (;;) {
      const batch = await get(`blocks/${parent}/children` + (cursor && "?start_cursor=" + encodeURIComponent(cursor)));
      if (!Array.isArray(batch.results)) throw Error("invalid block list");
      for (const block of batch.results) {
        const { type, has_children: nested } = block;
        const id = idOf(block.id);
        if (block.in_trash || block.archived || typeof nested !== "boolean" ||
          typeof type !== "string") throw Error("invalid block");
        const value = block[type];
        if (type === "child_page") {
          const name = value.title;
          if (snapshot && !category && !categories.includes(name)) continue;
          if (snapshot && !category && found.has(name)) throw Error("duplicate category");
          if (snapshot && !category) found.add(name);
          const page = await get("pages/" + id);
          const title = rich(page.properties.title.title, false);
          if (idOf(page.id) !== id || page.in_trash || page.archived || !title || title !== name ||
            !Number.isFinite(Date.parse(page.last_edited_time)) || typeof page.url !== "string" ||
            idOf(page.parent.page_id ?? page.parent.block_id) !== parent) throw Error("invalid page");
          const scope = category || name;
          const content = await children(id, scope, depth + 1);
          if (!snapshot) {
            blocks.push({ type, text: title, children: content });
            continue;
          }
          snapshot.pages.push({ id, title, category: scope, url: page.url,
            edited: page.last_edited_time, blocks: content });
        } else if (snapshot && !category) {
          if (nested || type === "child_database") snapshot.warnings.push("root " + type);
        } else if (!supported.has(type)) {
          if (!snapshot) throw Error("unsupported persona block");
          snapshot.warnings.push(id + " unsupported " + type);
        } else {
          let text = "";
          if (type === "bookmark" || type === "embed") text = value.url;
          else if (type === "equation") text = value.expression;
          else if (type === "table_row") text = "| " + value.cells.map((cell: Rich[]) => rich(cell)).join(" | ") + " |";
          else if (!["divider", "column", "column_list", "table"].includes(type)) {
            text = rich(value.rich_text, type !== "code");
            if (type === "to_do") text = (value.checked ? "[x] " : "[ ] ") + text;
          }
          if (typeof text !== "string") throw Error("invalid text");
          blocks.push({ type, text, children: nested ? await children(id, category, depth + 1) : [] });
        }
      }
      if (batch.has_more === false) return blocks;
      cursor = batch.next_cursor;
      if (batch.has_more !== true || typeof cursor !== "string" || !cursor || cursors.has(cursor))
        throw Error("incomplete pagination");
      cursors.add(cursor);
    }
  }
  return { blocks: await children(idOf(root)), found };
}
