import type { Content, Run } from "@/domain/content/Content";
import type { Block } from "./notionClient";

const tags = new Map<string, Content["tag"]>([
  ["paragraph", "p"], ["heading_1", "h1"], ["heading_2", "h2"],
  ["heading_3", "h3"], ["bulleted_list_item", "ul"], ["numbered_list_item", "ol"],
]);

function link(value: unknown) {
  if (typeof value !== "string" || !URL.canParse(value)) return;
  const url = new URL(value);
  if (["https:", "http:", "mailto:"].includes(url.protocol)
    && !url.username && !url.password) return value;
}

function toRun(item: unknown): Run {
  if (!item || typeof item !== "object" || !("plain_text" in item)
    || typeof item.plain_text !== "string") throw new Error("Invalid rich text");
  const style = "annotations" in item ? item.annotations : null;
  return {
    text: item.plain_text,
    bold: !!style && typeof style === "object" && "bold" in style && style.bold === true,
    href: "type" in item && item.type === "text" && "href" in item ? link(item.href) : undefined,
  };
}

export function toContent(blocks: Block[]): Content[] {
  return blocks.flatMap(({ type, value, children }) => {
    const tag = tags.get(type);
    if (!tag) return [];
    if (!Array.isArray(value.rich_text)) throw new Error("Invalid block");
    return [{ tag, runs: value.rich_text.map(toRun), children: toContent(children) }];
  });
}
