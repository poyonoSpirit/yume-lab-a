import test from "node:test";
import assert from "node:assert/strict";
import { normalize, sync } from "../../application/ssot/use-cases/syncFileSearch.ts";
import { readSSOT } from "../../infrastructure/notion/NotionSSOTRepository.ts";
import { validate } from "../../infrastructure/persistence/localSyncState.ts";
import type { State, Snapshot } from "../../domain/ssot/FileSearch";

const root = "0".repeat(32);
const id = "1".repeat(32);
const store = "fileSearchStores/demo";
const page = { id, title: "Story", category: "Profile", edited: "2026-01-01", url: "https://example.org",
  blocks: [{ type: "heading_2", text: "Title", children: [{ type: "code", text: "a\nb", children: [] }] }] };

function fixture() {
  const state: State = { root, store, entries: {} };
  const calls: string[] = [];
  const index = {
    async ensureActive() { calls.push("active"); return store + "/documents/" + calls.length; },
    async remove(name: string) { calls.push(name); },
  };
  const snapshot: Snapshot = { pages: [page], warnings: [] };
  const run = (allow = false, dryRun = false) => sync({
    state, read: async () => snapshot, connect: async () => index, allowDelete: allow, dryRun,
    report: () => {},
    save: s => {
      validate(s, root, store);
      calls.push("save");
    },
  });
  return { state, index, calls, snapshot, run };
}

test("Markdown, stable hash, create, skip and replace in order", async () => {
  const { state, calls, snapshot, run } = fixture();
  assert.match((await normalize(page)).content, /## Title\n  ```\n  a\n  b/);
  await run(false, true);
  assert.deepEqual(calls, []);
  assert.equal((await run()).success, 1);
  snapshot.pages = [{ ...page, edited: "2026-02-01" }];
  assert.equal((await run()).skipped, 1);
  const old = state.entries[id].name;
  snapshot.pages = [{ ...page, title: "New" }];
  await assert.rejects(run(), /approval/);
  assert.equal((await run(true)).success, 1);
  assert.deepEqual(calls, ["active", "save", "active", old, "save"]);
  assert.throws(() => validate(state, root, store + "x"));
});

test("failed indexing, incomplete snapshots and failed cleanup preserve state", async () => {
  const { state, calls, index, snapshot, run } = fixture();
  await run();
  const before = structuredClone(state);
  snapshot.pages = [{ ...page, title: "Changed" }];
  snapshot.warnings.push("missing category");
  await assert.rejects(run(true), /incomplete/);
  snapshot.warnings = [];
  index.ensureActive = async () => { throw Error("index failed"); };
  assert.equal((await run(true)).failures.length, 1);
  assert.deepEqual(calls, ["active", "save"]);
  index.ensureActive = async () => store + "/documents/new";
  index.remove = async () => { throw Error("timeout"); };
  assert.equal((await run(true)).failures.length, 1);
  assert.deepEqual(state, before);
});

test("only approved complete snapshots remove missing pages", async () => {
  const { state, snapshot, run } = fixture();
  await run();
  snapshot.pages = [];
  await assert.rejects(run(true), /incomplete/);
  snapshot.pages = [{ ...page, id: "2".repeat(32) }];
  await assert.rejects(run(), /approval/);
  assert.equal((await run(true)).success, 2);
  assert.equal(state.entries[id], undefined);
});

test("paginate owned children, ignore external pages, reject permissions and broken cursors", async t => {
  const block = { id, type: "child_page", child_page: { title: "Profile" }, has_children: true };
  const queue = [
    { results: [{ ...block, child_page: { title: "Private" } }], has_more: true, next_cursor: "more" },
    { results: [block], has_more: false },
    { id, parent: { page_id: root }, properties: { title: { title: [{ plain_text: "Profile" }] } },
      url: page.url, last_edited_time: page.edited },
    { results: [{ id, type: "image", has_children: false }], has_more: false },
    { results: [], has_more: true },
  ];
  const mock = t.mock.method(globalThis, "fetch", async () =>
    queue.length ? Response.json(queue.shift()) : new Response(null, { status: 403 }));
  const read = () => readSSOT(root, "fake", "2026-12-01");
  const snapshot = await read();
  assert.equal(mock.mock.callCount(), 4);
  assert.equal(snapshot.pages.length, 1);
  assert.equal(snapshot.warnings.length, 2);
  await assert.rejects(read(), /pagination/);
  await assert.rejects(read(), /403/);
});

test("SDK reuses a completed upload after interruption and requires retrieved text", async t => {
  const { fileSearch, displayName } = await import("../../infrastructure/gemini/geminiFileSearch.ts");
  const api = fileSearch("fake");
  const doc = await normalize(page);
  const remote = { name: store + "/documents/recovered", displayName: `ssot-${id}-${doc.hash}.md`,
    state: "STATE_ACTIVE" };
  const other = await normalize({ ...page, id: "3".repeat(32) });
  const first = { ...remote, name: store + "/documents/first", displayName: `ssot-${other.id}-${other.hash}.md` };
  const replies = [
    { name: store, displayName }, { documents: [first], nextPageToken: "second" },
    { documents: [remote] }, remote,
    { candidates: [{ groundingMetadata: { groundingChunks: [{ retrievedContext: { text: "Story" } }] } }] },
    { candidates: [] },
  ];
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json(replies.shift()));
  const index = await api.connect(fixture().state, [{ action: "CREATE", id, doc },
    { action: "CREATE", id: other.id, doc: other }]);
  assert.equal(await index.ensureActive(doc), remote.name);
  assert.equal(mock.mock.callCount(), 4);
  assert.equal(await api.verify(store, "test", "query"), 1);
  await assert.rejects(api.verify(store, "test", "query"), /no grounded text/);
});
