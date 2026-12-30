import { mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { Reply } from "../../domain/conversation/Message";

type Persona = { system: string; greeting: Extract<Reply, { kind: "text" }> };
const base = "data/generated";

export function readPersona(path = join(base, "persona")): Persona | null {
  try {
    // Resolve once so a concurrent sync cannot mix generations.
    const dir = realpathSync(/*turbopackIgnore: true*/ path);
    const system = readFileSync(join(dir, "system.md"), "utf8");
    const greeting = JSON.parse(readFileSync(join(dir, "greeting.json"), "utf8"));
    if (system.trim() && greeting.role === "poyon" && greeting.kind === "text" &&
        typeof greeting.text === "string" && greeting.text.trim()) return { system, greeting };
  } catch {
    return null;
  }
  return null;
}

export function publishPersona(persona: Persona, parent = base) {
  mkdirSync(parent, { recursive: true });
  const dir = mkdtempSync(join(parent, "persona-"));
  writeFileSync(join(dir, "system.md"), persona.system);
  writeFileSync(join(dir, "greeting.json"), JSON.stringify(persona.greeting) + "\n");
  const saved = readPersona(dir);
  if (!saved || saved.system !== persona.system || saved.greeting.text !== persona.greeting.text)
    throw Error("Persona verification failed");
  symlinkSync(basename(dir), dir + ".tmp", "dir");
  renameSync(dir + ".tmp", join(parent, "persona"));
}
