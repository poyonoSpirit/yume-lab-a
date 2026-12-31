import { readFileSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { readPersona } from "../../infrastructure/persistence/persona.ts";

const route = ".next/server/app/api/conversation";
const trace: { files: string[] } = JSON.parse(readFileSync(route + "/route.js.nft.json", "utf8"));
const files = new Set(trace.files.map(file => resolve(route, file)));
const base = resolve("data/generated/persona");
assert(files.has(base), "Missing Persona link");
for (const name of ["system.md", "greeting.json"]) {
  assert(files.has(realpathSync(resolve(base, name))), "Missing Persona file");
}
assert(![...files].some(file => file.startsWith(resolve(".ssot") + "/")), "Local state in trace");
const persona = readPersona();
assert(persona, "Invalid Persona");
assert(Object.keys(persona.greeting).sort().join() === "kind,role,text", "Unexpected greeting fields");
console.log("Conversation server trace and Persona verified");
