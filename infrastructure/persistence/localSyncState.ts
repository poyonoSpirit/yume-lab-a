import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import type { State } from "../../domain/ssot/FileSearch";

const path = ".ssot/state.json";
const lock = ".ssot/lock";
export async function exclusive(run: () => Promise<void>) {
  mkdirSync(".ssot", { recursive: true, mode: 0o700 });
  try { writeFileSync(lock, String(process.pid), { flag: "wx", mode: 0o600 }); }
  catch { throw Error("sync locked"); }
  try { await run(); } finally { unlinkSync(lock); }
}

export function validate(state: State, root: string, store: string) {
  if (state.root !== root || (store && state.store !== store) ||
    !/^fileSearchStores\/[a-z0-9-]+$/.test(state.store) ||
    !state.entries || typeof state.entries !== "object" || Array.isArray(state.entries))
    throw Error("invalid store or root");
  const names = new Set<string>();
  for (const [id, item] of Object.entries(state.entries)) {
    const prefix = state.store + "/documents/";
    if (!/^[a-f0-9]{32}$/.test(id) || !/^[a-f0-9]{64}$/.test(item.hash) ||
      !item.name.startsWith(prefix) || !/^[a-z0-9-]+$/.test(item.name.slice(prefix.length)) ||
      names.has(item.name) || item.status !== "active" || !Number.isFinite(Date.parse(item.syncedAt)))
      throw Error("invalid sync state");
    names.add(item.name);
  }
  return state;
}

export function load(root: string, store: string): State {
  if (existsSync(path)) return validate(JSON.parse(readFileSync(path, "utf8")), root, store);
  const state = { root, store, entries: {} };
  return store ? validate(state, root, store) : state;
}

export function save(state: State) {
  validate(state, state.root, state.store);
  writeFileSync(path + ".tmp", JSON.stringify(state, null, 2), { mode: 0o600 });
  renameSync(path + ".tmp", path);
}
