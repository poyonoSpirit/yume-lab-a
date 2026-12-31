import { limits } from "../../domain/conversation/limits.ts";
import "server-only";
import { readPersona } from "../persistence/persona";
import { ApiError, GoogleGenAI, type Content } from "@google/genai";
import { geminiSettings } from "@/config/env.server";
import { load } from "../persistence/localSyncState";
import { conversationConfig, readAnswer, tokenUsage } from "./conversationSearch";

export async function generateText(contents: Content[]) {
  const settings = geminiSettings();
  const persona = readPersona();
  if (!settings || !persona) return { error: "unavailable" } as const;
  let store = settings.store;
  try {
    if (process.env.NODE_ENV === "development" && !store) store = load(settings.root, "").store;
  } catch {
    return { error: "unavailable" } as const;
  }
  if (!store) return { error: "unavailable" } as const;
  const signal = AbortSignal.timeout(limits.timeoutMs);
  try {
    const client = new GoogleGenAI({
      apiKey: settings.apiKey,
      vertexai: false,
      httpOptions: { retryOptions: { attempts: 1 } },
    });
    const response = await client.models.generateContent({
      model: settings.model,
      contents,
      config: conversationConfig(store, signal, persona.system),
    });
    const text = response.text?.trim();
    if (text) {
      const { text: answer, ...stats } = readAnswer(text, response.candidates?.[0]?.groundingMetadata);
      if (process.env.NODE_ENV === "development") {
        console.info("[conversation:file-search]", JSON.stringify(stats));
      }
      if (!persona.system.split("\n").some(line => line.length >= 32 && answer.includes(line)) &&
          ![settings.apiKey, store, settings.root].some(value => value && answer.includes(value))) {
        return { text: answer, usage: tokenUsage(response.usageMetadata) } as const;
      }
    }
  } catch (error) {
    if (signal.aborted) return { error: "timeout" } as const;
    if (error instanceof ApiError) {
      if (error.status === 429) return { error: "limited" } as const;
      if ([400, 401, 403, 404].includes(error.status)) return { error: "unavailable" } as const;
    }
  }
  return { error: "failed" } as const;
}
