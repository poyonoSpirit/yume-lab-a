import { setTimeout as wait } from "node:timers/promises";

export async function request<T>(service: string, run: () => Promise<T>, attempts = 4): Promise<T> {
  for (let n = 1; ; n++) {
    try {
      return await run();
    } catch (error) {
      const { status, retryAfter } = error as { status?: number; retryAfter?: number };
      if (n >= attempts || (status && status !== 408 && status !== 429 && status < 500)) {
        throw new Error(service + " " + (Number.isInteger(status) ? status : "network/timeout"));
      }
      await wait(Math.min(30000, Math.max(500 * 2 ** (n - 1), retryAfter || 0)));
    }
  }
}
