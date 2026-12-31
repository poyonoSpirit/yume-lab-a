import "server-only";

export function notionSettings() {
  const token = process.env.NOTION_API_TOKEN?.trim();
  const version = process.env.NOTION_API_VERSION;
  const pageId = process.env.NOTION_WHATS_NEW_PAGE_ID?.replaceAll("-", "");
  if (!token || !version || !/^\d{4}-\d{2}-\d{2}$/.test(version)
    || !pageId || !/^[a-f0-9]{32}$/i.test(pageId)) {
    throw new Error("Invalid Notion configuration");
  }
  return { token, version, pageId };
}

export function geminiSettings() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim();
  if (!apiKey || !model) return null;
  const store = process.env.GEMINI_FILE_SEARCH_STORE_NAME?.trim() ?? "";
  const root = process.env.NOTION_SEMANTIC_SSOT_PAGE_ID?.replaceAll("-", "").toLowerCase() ?? "";
  if (store && !/^fileSearchStores\/[a-z0-9-]+$/.test(store)) return null;
  if (!store && (process.env.NODE_ENV !== "development" || !/^[a-f0-9]{32}$/.test(root))) return null;
  return { apiKey, model, store, root };
}
