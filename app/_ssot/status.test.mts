import test from "node:test";
import assert from "node:assert/strict";
import { fileSearch, displayName } from "../../infrastructure/gemini/geminiFileSearch.ts";
import { inspectFileSearch } from "../../application/ssot/use-cases/inspectFileSearch.ts";
import type { State } from "../../domain/ssot/FileSearch";

const store = "fileSearchStores/test";
const id = "a".repeat(32);
const hash = "b".repeat(64);
const name = store + "/documents/test";
const local: State = { root: "c".repeat(32), store, entries: {
  [id]: { hash, name, syncedAt: "2026-12-31", status: "active" },
} };
const doc = { name, displayName: `ssot-${id}-${hash}.md`, state: "STATE_ACTIVE",
  sizeBytes: "513", updateTime: "2026-12-31T00:00:00Z" };

test("read-only SDK inventory preserves duplicates across pages", async t => {
  const responses = [
    { name: store, displayName },
    { documents: [doc], nextPageToken: "more" },
    { documents: [{ ...doc, name: name + "2" }] },
  ];
  const calls: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    const req = new Request(url, init);
    calls.push(req.method + " " + req.url);
    return Response.json(responses.shift());
  });
  const { documents } = await fileSearch("fake").inspect(store);
  assert.equal(calls.length, 3);
  assert.ok(calls.every(call => call.startsWith("GET ")));
  assert.match(calls[2], /pageToken=more/);
  const result = inspectFileSearch(local, documents, []);
  assert.deepEqual(result.categories, { 不明: 2 });
  assert.equal(result.issues.length, 2);
  assert.match(result.issues.join(" "), /孤立.*重複/);
});

test("metadata overrides current Notion category, missing and mismatched identities are reported", () => {
  const pages = [{ id, category: "FAQ", title: "Title", url: "", edited: "", blocks: [] }];
  const ok = inspectFileSearch(local, [doc], pages);
  assert.deepEqual(ok.issues, []);
  assert.deepEqual(ok.categories, { FAQ: 1 });
  assert.equal(ok.rows[0].sizeBytes, "513");
  assert.equal(ok.rows[0].updateTime, doc.updateTime);
  const result = inspectFileSearch(local, [{ ...doc, displayName: `ssot-${id}-${"f".repeat(64)}.md`,
    state: "STATE_FAILED", customMetadata: [{ key: "category", stringValue: "Works" }] }], pages);
  assert.deepEqual(result.categories, { Works: 1 });
  assert.match(result.issues.join(" "), /ハッシュ不一致.*索引未完了/);
  assert.match(inspectFileSearch(local, [], []).issues[0], /未登録/);
});
