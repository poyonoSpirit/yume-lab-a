import type { Block } from "../../../domain/ssot/FileSearch";

export function markdown(blocks: Block[], indent = ""): string {
  return blocks.map(({ type, text, children }) => {
    const prefix: Record<string, string> = {
      child_page: "## ", heading_1: "# ", heading_2: "## ", heading_3: "### ", heading_4: "#### ",
      numbered_list_item: "1. ", bulleted_list_item: "- ", quote: "> ",
      to_do: "- ", toggle: "- ", divider: "---", callout: "> ",
    };
    const fence = "`".repeat(Math.max(3, ...Array.from(text.matchAll(/`+/g), m => m[0].length + 1)));
    const line = type === "code" ? fence + "\n" + text + "\n" + fence : (prefix[type] ?? "") + text;
    return [line.replace(/^/gm, indent), markdown(children, indent + (type.includes("column") ? "" : "  "))]
      .filter(Boolean).join("\n");
  }).join("\n\n");
}
