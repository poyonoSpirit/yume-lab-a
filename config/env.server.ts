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

export function conversationSettings() {
  if (process.env.CONVERSATION_ENABLED !== "true") return null;
  const local = process.env.NODE_ENV === "development" && !process.env.VERCEL;
  if (!local && !(process.env.VERCEL === "1" && process.env.VERCEL_ENV === "production")) return null;
  const origin = process.env.CONVERSATION_ALLOWED_ORIGIN;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const secret = process.env.CONVERSATION_IP_HASH_SECRET;
  if (!origin || !url || !token || !secret || !/^(?:[\da-f]{2}){32,}$/i.test(secret)) return null;
  try {
    const parsed = new URL(origin);
    if (parsed.origin !== origin || (local
      ? !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin)
      : parsed.protocol !== "https:")) return null;
    const redis = new URL(url);
    if (redis.origin !== url || redis.protocol !== "https:" || !redis.hostname.endsWith(".upstash.io")) return null;
    return { origin, url, token, secret, local, model: process.env.GEMINI_MODEL?.trim(),
      budgetOnly: process.env.CONVERSATION_BUDGET_ONLY === "true" };
  } catch {
    return null;
  }
}
