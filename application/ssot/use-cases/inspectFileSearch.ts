import type { Page, State } from "../../../domain/ssot/FileSearch";

type Registration = {
  name?: string;
  displayName?: string;
  state?: string;
  sizeBytes?: string;
  updateTime?: string;
  customMetadata?: { key?: string; stringValue?: string }[];
};

export function inspectFileSearch(state: State, documents: Registration[], pages: Page[]) {
  const sources = new Map(pages.map(page => [page.id, page]));
  const local = new Map(Object.entries(state.entries).map(([id, entry]) => [entry.name, { id, ...entry }]));
  const missing = new Map(local);
  const categories = new Map<string, number>();
  const groups = new Map<string, string[]>();
  const issues: string[] = [];
  const rows = documents.map(doc => {
    const name = doc.name ?? "";
    const label = doc.displayName ?? "";
    const match = /^ssot-([a-f0-9]{32})-([a-f0-9]{64})\.md$/.exec(label);
    const entry = local.get(name);
    missing.delete(name);
    if (!entry) issues.push(`孤立（ローカル未追跡） ${name}`);
    else if (entry.id !== match?.[1] || entry.hash !== match?.[2])
      issues.push(`ページIDまたはハッシュ不一致 ${name}`);
    if (doc.state !== "STATE_ACTIVE") issues.push(`索引未完了 ${name} ${doc.state ?? "不明"}`);
    const id = match?.[1] ?? entry?.id;
    const key = id ?? (label || name);
    const group = groups.get(key) ?? [];
    group.push(name);
    groups.set(key, group);
    const page = id ? sources.get(id) : undefined;
    const metadata = doc.customMetadata?.find(m => m.key === "category")?.stringValue;
    const category = metadata || page?.category || "不明";
    categories.set(category, (categories.get(category) ?? 0) + 1);
    return { category, title: page?.title, displayName: label, name,
      sizeBytes: doc.sizeBytes, state: doc.state, updateTime: doc.updateTime };
  });
  for (const [key, names] of groups) {
    if (names.length > 1) issues.push(`重複 ${key} ${names.join(", ")}`);
  }
  for (const [name, entry] of missing) issues.push(`未登録 ${entry.id} ${name}`);
  return { rows, categories: Object.fromEntries(categories), issues };
}
