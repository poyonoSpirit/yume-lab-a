import { GoogleGenAI, type Document as Remote } from "@google/genai";
import { setTimeout as wait } from "node:timers/promises";
import type { Index } from "../../application/ssot/ports/FileSearch";
import type { Change, State } from "../../domain/ssot/FileSearch";
import { request } from "../persistence/syncRequest.ts";

export const displayName = "yume-lab-a-semantic-ssot";
const label = (id: string, hash: string) => `ssot-${id}-${hash}.md`;

export function fileSearch(apiKey: string) {
  const client = new GoogleGenAI({ apiKey, vertexai: false,
    httpOptions: { timeout: 60000, retryOptions: { attempts: 1 } } });
  const stores = client.fileSearchStores;
  const docs = stores.documents;

  async function initialize() {
    const matches = await request("list stores", async () => {
      const names = [];
      for await (const store of await stores.list()) {
        if (store.displayName === displayName) names.push(store.name);
      }
      return names;
    });
    if (matches.length) throw Error("existing store: configure GEMINI_FILE_SEARCH_STORE_NAME");
    const store = await request("create store", () => stores.create({ config: { displayName } }), 1);
    if (!store.name) throw Error("missing store name");
    return store.name;
  }

  async function inspect(parent: string) {
    const store = await request("get store", () => stores.get({ name: parent }));
    if (store.displayName !== displayName || store.name !== parent) throw Error("wrong store");
    // SDK 3.12 stores nextPageToken on the supplied config object.
    const documents = await request("list documents", async () => {
      const result: Remote[] = [];
      for await (const item of await docs.list({ parent, config: { pageSize: 10 } })) {
        if (!item.name?.startsWith(parent + "/documents/")) throw Error("invalid document resource");
        result.push(item);
      }
      return result;
    });
    return { store, documents };
  }

  async function connect({ store: parent, entries }: State, changes: Change[]): Promise<Index> {
    const { documents } = await inspect(parent);
    const inventory = new Map<string, Remote>();
    for (const item of documents) {
      if (!item.displayName || inventory.has(item.displayName)) throw Error("unexpected document");
      inventory.set(item.displayName, item);
    }
    const expected = new Set(changes.flatMap(c => "doc" in c ? [label(c.id, c.doc.hash)] : []));
    for (const [id, entry] of Object.entries(entries)) {
      const key = label(id, entry.hash);
      const item = inventory.get(key);
      expected.add(key);
      if (item && (item.name !== entry.name || item.state !== "STATE_ACTIVE")) throw Error("state mismatch");
      if (!item && !changes.some(c => c.id === id && c.action !== "SKIP")) throw Error("missing remote document");
    }
    for (const key of inventory.keys()) if (!expected.has(key)) throw Error("unmanaged document");
    return {
      async ensureActive(doc) {
        const key = label(doc.id, doc.hash);
        let name = inventory.get(key)?.name;
        if (!name) {
          // A timed-out POST may already have committed. Reconcile by label on the next run.
          const upload = await request("upload", () => stores.uploadToFileSearchStore({
            fileSearchStoreName: parent, file: new Blob([doc.content], { type: "text/markdown" }),
            config: { displayName: key, mimeType: "text/markdown" },
          }), 1);
          let op: typeof upload = upload;
          for (let i = 0; !op.done && i < 60; i++) {
            await wait(2000);
            op = await request("poll upload", () => client.operations.get({ operation: op }));
          }
          if (op.error || !op.done || !op.response?.documentName) throw Error("index operation failed or timed out");
          name = op.response.documentName;
          if (!name.includes("/")) name = parent + "/documents/" + name;
        }
        const resource = name;
        if (!resource.startsWith(parent + "/documents/") || !/^[a-z0-9-]+$/.test(resource.slice(parent.length + 11)))
          throw Error("wrong document name");
        for (let i = 0; i < 60; i++) {
          const item = await request("get document", () => docs.get({ name: resource }));
          if (item.name !== resource || item.displayName !== key) throw Error("document mismatch");
          if (item.state === "STATE_ACTIVE") return resource;
          if (item.state !== "STATE_PENDING") throw Error("index failed");
          await wait(2000);
        }
        throw Error("index timeout");
      },
      async remove(name) {
        if (![...inventory.values()].some(item => item.name === name)) {
          // Recover from a crash between DELETE and the atomic state write.
          await request("confirm deletion", async () => {
            try { await docs.get({ name }); }
            catch (e) { if ((e as {status?:number}).status === 404) return; throw e; }
            throw Error("inventory mismatch");
          });
          return;
        }
        await request("delete", () => docs.delete({ name, config: { force: true } }));
      },
    };
  }

  async function verify(store: string, model: string, contents: string) {
    const result = await request("search", () => client.models.generateContent({
      model, contents, config: { tools: [{ fileSearch: { fileSearchStoreNames: [store] } }] },
    }), 1);
    const chunks = result.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const hits = chunks.filter(c => c.retrievedContext?.text?.trim());
    if (!hits.length) throw Error("no grounded text");
    return hits.length;
  }
  return { initialize, connect, verify, inspect };
}
