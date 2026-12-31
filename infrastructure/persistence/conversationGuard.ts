import { createHmac, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import type { ConversationGuard } from "../../application/conversation/ports/ConversationGuard";
import { limits } from "../../domain/conversation/limits.ts";

type Settings = { url: string; token: string; secret: string; local: boolean };

function network(ip: string) {
  if (isIP(ip) === 4) return ip;
  if (isIP(ip) !== 6 || ip.includes("%")) throw Error("Invalid address");
  const [left, right] = new URL("http://[" + ip + "]").hostname.slice(1, -1).split("::");
  const head = left ? left.split(":") : [];
  const tail = right ? right.split(":") : [];
  const parts = [...head, ...Array(8 - head.length - tail.length).fill("0"), ...tail];
  if (parts.slice(0, 6).join(":") === "0:0:0:0:0:ffff") {
    return Buffer.from(parts.slice(6).map(part => part.padStart(4, "0")).join(""), "hex").join(".");
  }
  return parts.slice(0, 4).join(":") + "::/64";
}

// All keys share one Redis cluster slot. Reject a stale request crossing midnight.
const script = `
local clock = redis.call('TIME')
local now = tonumber(clock[1])
if now < tonumber(ARGV[1]) or now >= tonumber(ARGV[2]) then return -1 end
local ms = now * 1000 + math.floor(tonumber(clock[2]) / 1000)
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ms - 60000)
if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[4]) then return 0 end
for i = 2, 4 do
  local count = tonumber(redis.call('GET', KEYS[i]) or '0')
  if not count or count < 0 or count ~= math.floor(count) then return -1 end
  if count >= tonumber(ARGV[i + 3]) then return 0 end
end
if redis.call('ZADD', KEYS[1], 'NX', ms, ARGV[8]) ~= 1 then return -1 end
redis.call('EXPIRE', KEYS[1], 61)
for i = 2, 4 do
  redis.call('INCR', KEYS[i])
  redis.call('EXPIREAT', KEYS[i], tonumber(ARGV[i == 4 and 3 or 2]) + 60)
end
return 1`;

export function reservation(settings: Settings, ip: string, now = Date.now()) {
  const id = createHmac("sha256", Buffer.from(settings.secret, "hex")).update(network(ip)).digest("hex");
  const prefix = settings.local ? "{conversation-dev}:" : "{conversation}:";
  const offset = 9 * 3600;
  const day = Math.floor((now / 1000 + offset) / 86400) * 86400 - offset;
  const date = new Date(now + offset * 1000);
  const monthEnd = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) / 1000 - offset;
  return ["EVAL", script, "4", prefix + "minute:" + id, prefix + day + ":" + id,
    prefix + "day:" + day, prefix + "month:" + monthEnd,
    day, day + 86400, monthEnd, limits.userMinute, limits.userDay, limits.siteDay, limits.siteMonth,
    randomUUID()].map(String);
}

export function conversationGuard(settings: Settings, ip: string | null): ConversationGuard {
  return {
    async reserve() {
      if (!ip) return "unavailable";
      try {
        const response = await fetch(settings.url, {
          method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(3000),
          headers: { Authorization: "Bearer " + settings.token, "Content-Type": "application/json" },
          body: JSON.stringify(reservation(settings, ip)),
        });
        if (!response.ok) return "unavailable";
        const data = await response.json();
        if (!data || typeof data !== "object" || "error" in data) return "unavailable";
        return data.result === 1 ? "allowed" : data.result === 0 ? "limited" : "unavailable";
      } catch {
        return "unavailable";
      }
    },
  };
}
