import { respondToUser } from "@/application/conversation/use-cases/respondToUser";
import { conversation } from "@/config/conversation.config";
import { geminiConversationGateway } from "@/infrastructure/gemini/GeminiConversationGateway";

const status = { invalid: 400, oversized: 413, unavailable: 503, failed: 502, limited: 429, timeout: 504 };

function failure(code: keyof typeof status) {
  return Response.json({ error: { code } }, { status: status[code] });
}

export function GET() {
  return new Response(null, { status: 404 });
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") return new Response(null, { status: 404 });
  const { headers, body } = request;
  const origin = headers.get("origin");
  if (!origin || !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin)
    || new URL(origin).host !== headers.get("host")) return new Response(null, { status: 403 });
  if (!body || headers.get("content-type")?.split(";")[0].trim() !== "application/json") return failure("invalid");

  let input: unknown;
  try {
    const reader = body.getReader();
    const buffer = new Uint8Array(65536);
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > buffer.length) {
        await reader.cancel();
        return failure("oversized");
      }
      buffer.set(value, size);
      size += value.length;
    }
    input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, size)));
  } catch {
    return failure("invalid");
  }
  const result = await respondToUser(input, conversation.preset.label, geminiConversationGateway);
  if (result.error) return failure(result.error);
  return Response.json(result);
}
