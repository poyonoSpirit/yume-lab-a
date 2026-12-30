import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { generatePersona } from "../../application/ssot/use-cases/generatePersona.ts";
import { publishPersona, readPersona } from "../../infrastructure/persistence/persona.ts";
import { readPersonaBlocks } from "../../infrastructure/notion/NotionSSOTRepository.ts";

const names = ["Identity", "Personality", "Speech Style", "Behavior Policy", "Unknown Information", "Initial Greeting"];
const blocks = names.map((name, i) => ({
  type: "child_page", text: "0" + (i + 1) + ". " + name,
  children: [{ type: "paragraph", text: "value" + i + "\nline", children: [] }],
}));

test("nested headings and numbered pages keep canonical order and separate greeting", () => {
  const result = generatePersona([{ type: "column", text: "", children:
    blocks.toReversed().flatMap(b => [{ ...b, type: "heading_2", children: [] }, ...b.children]) }]);
  assert.equal(result.greeting.text, "value5\nline");
  assert.deepEqual(result.system.match(/value\d/g), ["value0","value1","value2","value3","value4"]);
  assert.throws(() => generatePersona(blocks.slice(1)));
  assert.throws(() => generatePersona([...blocks, blocks[0]]));
  assert.throws(() => generatePersona([...blocks.slice(0,5), { ...blocks[5], children: [] }]));
});

test("only verified pairs replace the active version", () => {
  const dir = mkdtempSync(join(tmpdir(), "persona-"));
  const current = () => readPersona(join(dir, "persona"));
  try {
    assert.equal(current(), null);
    const first = generatePersona(blocks);
    publishPersona(first, dir);
    assert.throws(() => publishPersona({ ...first, system: "" }, dir));
    assert.deepEqual(current(), first);
    const next = { system: "updated", greeting: { ...first.greeting, text: "new" } };
    publishPersona(next, dir);
    assert.deepEqual(current(), next);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("Notion follows cursors and rejects incomplete pagination", async t => {
  const read = () => readPersonaBlocks("a".repeat(32), "test", "test");
  const mock = t.mock.method(globalThis, "fetch", async (url: string) =>
    Response.json({ results: [], has_more: !url.includes("start_cursor"), next_cursor: "next" }));
  assert.deepEqual(await read(), []);
  assert.equal(mock.mock.callCount(), 2);
  mock.mock.mockImplementation(async () => Response.json({ results: [], has_more: true }));
  await assert.rejects(read);
});
