import type { Block, Change, Document, Page, Snapshot, State } from "../../../domain/ssot/FileSearch";
import type { Index, Save } from "../ports/FileSearch";

function markdown(blocks: Block[], indent = ""): string {
  return blocks.map(({ type, text, children }) => {
    const prefix: Record<string, string> = {
      heading_1: "# ", heading_2: "## ", heading_3: "### ", heading_4: "#### ",
      numbered_list_item: "1. ", bulleted_list_item: "- ", quote: "> ",
      to_do: "- ", toggle: "- ", divider: "---", callout: "> ",
    };
    const fence = "`".repeat(Math.max(3, ...Array.from(text.matchAll(/`+/g), m => m[0].length + 1)));
    const line = type === "code" ? fence + "\n" + text + "\n" + fence : (prefix[type] ?? "") + text;
    return [line.replace(/^/gm, indent), markdown(children, indent + (type.includes("column") ? "" : "  "))]
      .filter(Boolean).join("\n");
  }).join("\n\n");
}

export async function normalize({ blocks, ...page }: Page): Promise<Document> {
  const content = `# ${page.title}\n\nCategory: ${page.category}\n\n${markdown(blocks)}`.trimEnd() + "\n";
  const bytes = new TextEncoder().encode(content);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  return { ...page, content, hash };
}

export async function plan(snapshot: Snapshot, state: State): Promise<Change[]> {
  const changes: Change[] = [];
  const missing = new Set(Object.keys(state.entries));
  for (const page of snapshot.pages) {
    const doc = await normalize(page);
    const old = state.entries[doc.id];
    missing.delete(doc.id);
    changes.push({ id: doc.id, doc, old,
      action: !old ? "CREATE" : old.hash === doc.hash ? "SKIP" : "UPDATE" });
  }
  for (const id of missing) changes.push({ action: "DELETE", id, old: state.entries[id] });
  return changes;
}

type SyncOptions = {
  state: State;
  read: () => Promise<Snapshot>;
  connect: (state: State, changes: Change[]) => Promise<Index>;
  save: Save;
  report: (changes: Change[], warnings: string[]) => void;
  allowDelete?: boolean;
  dryRun?: boolean;
};

export async function sync({ state, read, connect, save, report, allowDelete, dryRun }: SyncOptions) {
  if (!dryRun && !state.store) throw Error("missing store");
  const snapshot = await read();
  const changes = await plan(snapshot, state);
  report(changes, snapshot.warnings);
  if (!snapshot.pages.length || snapshot.warnings.length) throw Error("incomplete snapshot");
  const result = { success: 0, skipped: changes.filter(c => c.action === "SKIP").length,
    failures: [] as { id: string; error: unknown }[] };
  if (!state.store) return result;
  const index = await connect(state, changes);
  if (dryRun) return result;
  if (!allowDelete && changes.some(c => c.old && c.action !== "SKIP")) throw Error("approval required: --allow-delete");
  // Never start source removals after a failed replacement.
  for (const change of changes) {
    const { id, action, old } = change;
    if (action === "SKIP") continue;
    try {
      const entries = { ...state.entries };
      if (action === "DELETE") {
        if (result.failures.length) throw Error("deletion blocked");
        await index.remove(old.name);
        delete entries[id];
      } else {
        const name = await index.ensureActive(change.doc);
        if (old && old.name !== name) await index.remove(old.name);
        entries[id] = { name, hash: change.doc.hash, syncedAt: new Date().toISOString(), status: "active" };
      }
      save({ ...state, entries });
      state.entries = entries;
      result.success++;
    } catch (error) {
      result.failures.push({ id, error });
    }
  }
  return result;
}
