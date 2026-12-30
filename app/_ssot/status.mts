import { inspectFileSearch } from "../../application/ssot/use-cases/inspectFileSearch.ts";
import { fileSearch } from "../../infrastructure/gemini/geminiFileSearch.ts";
import { readSSOT } from "../../infrastructure/notion/NotionSSOTRepository.ts";
import { load } from "../../infrastructure/persistence/localSyncState.ts";
import type { Page } from "../../domain/ssot/FileSearch";

const apiKey = process.env.GEMINI_API_KEY?.trim();
const token = process.env.NOTION_API_TOKEN?.trim();

function print(...fields: unknown[]) {
  let line = fields.map(value => JSON.stringify(value ?? "不明")).join("\t");
  for (const secret of [apiKey, token]) if (secret) line = line.replaceAll(secret, "[REDACTED]");
  console.log(line);
}

async function status() {
  const root = process.env.NOTION_SEMANTIC_SSOT_PAGE_ID?.replaceAll("-", "").toLowerCase();
  if (!apiKey || !root || !/^[0-9a-f]{32}$/.test(root)) throw Error("configuration");
  const state = load(root, process.env.GEMINI_FILE_SEARCH_STORE_NAME?.trim() ?? "");
  if (!state.store) throw Error("missing store");
  const { store, documents } = await fileSearch(apiKey).inspect(state.store);
  print("Store", store.displayName, store.name, "登録数", documents.length,
    "ローカル", Object.keys(state.entries).length);

  let pages: Page[] = [];
  const version = process.env.NOTION_API_VERSION;
  if (token && version && /^\d{4}-\d{2}-\d{2}$/.test(version)) {
    try {
      const snapshot = await readSSOT(root, token, version);
      pages = snapshot.pages;
      if (snapshot.warnings.length) print("注意", "Notion の取得に警告あり", snapshot.warnings.length);
    } catch {
      print("注意", "Notion の読み取りに失敗。カテゴリは Gemini の情報のみ使用");
    }
  }
  const { rows, categories, issues } = inspectFileSearch(state, documents, pages);
  print("カテゴリ", "現Notionタイトル", "Gemini表示名", "リソース名", "サイズ(B)", "索引状態", "更新日時");
  for (const row of rows) print(row.category, row.title, row.displayName, row.name,
    row.sizeBytes, row.state, row.updateTime);
  print("カテゴリ別登録数", categories);
  print("不整合・索引未完了", issues.length);
  for (const issue of issues) print(issue);
  if (issues.length) process.exitCode = 2;
}

status().catch(error => {
  const message = error instanceof Error ? error.message : "";
  print("確認失敗", /^(configuration|missing store|wrong store|invalid store or root|invalid sync state|(get store|list documents) (\d{3}|network\/timeout))$/.test(message)
    ? message : "設定・ローカル状態・API応答を確認してください");
  process.exitCode = 1;
});
