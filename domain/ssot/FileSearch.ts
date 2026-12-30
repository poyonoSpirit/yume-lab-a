export type Block = { type: string; text: string; children: Block[] };
export type Page = {
  id: string;
  title: string;
  category: string;
  url: string;
  edited: string;
  blocks: Block[];
};
export type Document = Omit<Page, "blocks"> & { content: string; hash: string };
export type Entry = { hash: string; name: string; syncedAt: string; status: "active" };
export type State = { root: string; store: string; entries: Record<string, Entry> };
export type Snapshot = { pages: Page[]; warnings: string[] };
export type Change =
  | { action: "DELETE"; id: string; old: Entry }
  | { action: "CREATE" | "UPDATE" | "SKIP"; id: string; doc: Document; old?: Entry };
