import { generatePersona } from "../../application/ssot/use-cases/generatePersona.ts";
import { readPersonaBlocks } from "../../infrastructure/notion/NotionSSOTRepository.ts";
import { publishPersona } from "../../infrastructure/persistence/persona.ts";

function required(key: string) {
  const value = process.env[key]?.trim();
  if (!value) throw Error("Missing " + key);
  return value;
}

let stage = "Notion";
try {
  const blocks = await readPersonaBlocks(required("NOTION_PERSONA_SSOT_PAGE_ID"),
    required("NOTION_API_TOKEN"), required("NOTION_API_VERSION"));
  stage = "validation";
  const persona = generatePersona(blocks);
  stage = "publish";
  publishPersona(persona);
  console.log("Persona synced (6/6): system.md, greeting.json");
} catch (error) {
  const detail = error instanceof Error && /^(Missing |Duplicate )/.test(error.message) ? error.message : "";
  console.error("Persona sync failed:", stage, detail);
  process.exitCode = 1;
}
