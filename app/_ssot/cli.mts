import { readSSOT } from "../../infrastructure/notion/NotionSSOTRepository.ts";
import { fileSearch, displayName } from "../../infrastructure/gemini/geminiFileSearch.ts";
import { exclusive, load, save } from "../../infrastructure/persistence/localSyncState.ts";
import { sync } from "../../application/ssot/use-cases/syncFileSearch.ts";
import type { Change } from "../../domain/ssot/FileSearch";

function required(key: string) {
  const value = process.env[key]?.trim();
  if (!value) throw Error("missing " + key);
  return value;
}

function reason(error: unknown) {
  if (!(error instanceof Error) || error.constructor !== Error) return "invalid response or local state";
  const message = error.message;
  return /^[a-zA-Z0-9 _:/.()-]{1,100}$/.test(message) &&
    ![process.env.NOTION_API_TOKEN, process.env.GEMINI_API_KEY].some(k => k && message.includes(k))
    ? message : "unexpected error";
}

function report(changes: Change[], warnings: string[]) {
  for (const warning of warnings) console.warn("WARNING", warning);
  for (const action of ["CREATE", "UPDATE", "SKIP", "DELETE"]) {
    const rows = changes.filter(c => c.action === action);
    console.log(action, rows.length);
    for (const c of rows) console.log(c.id, "doc" in c ? JSON.stringify([c.doc.category, c.doc.title]) : "",
      c.old?.name ?? "");
  }
}

async function main() {
  const [mode, option, ...extra] = process.argv.slice(2);
  if (extra.length || !["init", "sync", "dry", "verify"].includes(mode) ||
    (option && mode !== "verify" && !(mode === "sync" && option === "--allow-delete"))) throw Error("invalid arguments");
  const root = required("NOTION_SEMANTIC_SSOT_PAGE_ID").replaceAll("-", "").toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(root)) throw Error("invalid root");
  const state = load(root, process.env.GEMINI_FILE_SEARCH_STORE_NAME?.trim() ?? "");
  const gemini = () => fileSearch(required("GEMINI_API_KEY"));
  console.log("Store", state.store || "(unset)");
  if (mode === "init" && !state.store) {
    console.log("CREATE Store", displayName);
    state.store = await gemini().initialize();
    console.log("GEMINI_FILE_SEARCH_STORE_NAME=" + state.store);
    save(state);
    return;
  }
  if (mode !== "dry" && !state.store) throw Error("missing store");
  if (mode === "init" || mode === "verify") {
    const api = gemini();
    await api.connect(state, []);
    if (mode === "init") save(state);
    else console.log("Grounded chunks", await api.verify(state.store, required("GEMINI_MODEL"),
      option || "Profile に書かれた活動内容を資料から引用してください。"));
    return;
  }
  const version = required("NOTION_API_VERSION");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(version)) throw Error("invalid version");
  const result = await sync({
    state, save, report,
    read: () => readSSOT(root, required("NOTION_API_TOKEN"), version),
    connect: (current, changes) => gemini().connect(current, changes),
    allowDelete: option === "--allow-delete",
    dryRun: mode === "dry",
  });
  if (mode === "dry") return;
  for (const failure of result.failures) console.error(failure.id, reason(failure.error));
  console.log({ success: result.success, failed: result.failures.length, skipped: result.skipped });
  if (result.failures.length) process.exitCode = 1;
}

exclusive(main).catch(error => {
  console.error("failed", reason(error));
  process.exitCode = 1;
});
