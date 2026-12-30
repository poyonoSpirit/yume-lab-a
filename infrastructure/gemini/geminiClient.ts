import "server-only";
import { ApiError, GoogleGenAI, type Content } from "@google/genai";
import { geminiSettings } from "@/config/env.server";

export async function generateText(contents: Content[]) {
  const settings = geminiSettings();
  if (!settings) return { error: "unavailable" } as const;
  const signal = AbortSignal.timeout(30_000);
  try {
    const client = new GoogleGenAI({
      apiKey: settings.apiKey,
      vertexai: false,
      httpOptions: { retryOptions: { attempts: 1 } },
    });
    const response = await client.models.generateContent({
      model: settings.model,
      contents,
      config: { maxOutputTokens: 1024, abortSignal: signal },
    });
    const text = response.text?.trim();
    if (text) return { text } as const;
  } catch (error) {
    if (signal.aborted) return { error: "timeout" } as const;
    if (error instanceof ApiError) {
      if (error.status === 429) return { error: "limited" } as const;
      if ([400, 401, 403].includes(error.status)) return { error: "unavailable" } as const;
    }
  }
  return { error: "failed" } as const;
}
