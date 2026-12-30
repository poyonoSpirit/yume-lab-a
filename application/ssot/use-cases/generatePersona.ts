import type { Block } from "../../../domain/ssot/FileSearch";
import type { Reply } from "../../../domain/conversation/Message";
import { markdown } from "./markdown.ts";

const sections = ["Identity", "Personality", "Speech Style", "Behavior Policy", "Unknown Information", "Initial Greeting"];
const label = (text: string) => text.trim().replace(/^\d+[.．、)\-]?\s*/, "").replace(/\s+/g, " ").toLowerCase();
const heading = (block: Block) => block.type === "child_page" || block.type.startsWith("heading_");

function lines(blocks: Block[]): string[] {
  return blocks.flatMap(block => [block.text, ...lines(block.children)]);
}

export function generatePersona(root: Block[]) {
  const found = new Map<string, Block[]>();
  function collect(blocks: Block[]) {
    let current: Block[] | undefined;
    let level = 0;
    for (const block of blocks) {
      const name = heading(block) && sections.find(key => label(key) === label(block.text));
      if (name) {
        if (found.has(name)) throw Error("Duplicate " + name);
        current = [...block.children];
        found.set(name, current);
        level = block.type === "child_page" ? 0 : Number(block.type.slice(-1));
        if (!level) current = undefined;
      } else {
        if (block.type.startsWith("heading_") && Number(block.type.slice(-1)) <= level) current = undefined;
        if (current) current.push(block);
        else collect(block.children);
      }
    }
  }
  collect(root);
  const bodies = sections.map(name => {
    const blocks = [...(found.get(name) ?? [])];
    if (blocks[0] && heading(blocks[0]) && label(blocks[0].text) === label(name)) {
      const first = blocks.shift()!;
      blocks.unshift(...first.children);
    }
    if (!lines(blocks).some(line => line.trim())) throw Error("Missing or empty " + name);
    return blocks;
  });
  const greeting: Extract<Reply, { kind: "text" }> = {
    role: "poyon", kind: "text", text: lines(bodies.pop()!).join("\n").trim(),
  };
  const system = bodies.map((blocks, i) => "# " + sections[i] + "\n\n" + markdown(blocks)).join("\n\n") + "\n";
  return { system, greeting };
}
