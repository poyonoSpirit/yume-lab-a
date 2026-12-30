import "server-only";
import { connection } from "next/server";
import { getWhatsNew } from "@/application/content/use-cases/getWhatsNew";
import { notionSettings } from "@/config/env.server";
import type { Content } from "@/domain/content/Content";
import { notionContentRepository } from "@/infrastructure/notion/NotionContentRepository";
import { NotionError } from "@/infrastructure/notion/notionClient";

// One public page per server process. Share concurrent refreshes across both routes.
let cached: Content[] | null = null;
let expires = 0;
let pending: Promise<Content[] | null> | undefined;

async function refresh(settings: ReturnType<typeof notionSettings>) {
  try {
    const repository = notionContentRepository(settings);
    cached = await getWhatsNew(repository);
    expires = Date.now() + 300_000;
  } catch (error) {
    if (error instanceof NotionError && [400, 401, 403, 404].includes(error.status)) {
      cached = null;
    }
    expires = Date.now() + 10_000;
  }
  return cached;
}

export async function loadWhatsNew() {
  await connection();
  let settings;
  try {
    settings = notionSettings();
  } catch {
    cached = null;
    expires = 0;
    return null;
  }
  if (Date.now() < expires) return cached;
  return pending ??= refresh(settings).finally(() => { pending = undefined; });
}
