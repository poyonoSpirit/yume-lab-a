import { createHmac, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import type { ConversationGuard } from "../../application/conversation/ports/ConversationGuard";
import { budget, hold, limits } from "../../domain/conversation/limits.ts";

type Settings = { url: string; token: string; secret: string; local: boolean; budgetOnly: boolean; model: string | undefined };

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
for i = 1, 3 do
  local window = i == 3 and 3600000 or 60000
  redis.call('ZREMRANGEBYSCORE', KEYS[i], '-inf', ms - window)
  if redis.call('ZCARD', KEYS[i]) >= tonumber(ARGV[i + 3]) then return 0 end
end
for i = 4, 5 do
  local count = redis.call('GET', KEYS[i]) or '0'
  if not string.match(count, '^%d+$') then return -1 end
  -- Keep counting across mode changes, including rollback to the fixed caps.
  if ARGV[11] ~= '1' and tonumber(count) >= tonumber(ARGV[i + 3]) then return 0 end
end
local used = redis.call('HGET', KEYS[6], 'used')
if not used and redis.call('EXISTS', KEYS[6]) == 1 then return -1 end
used = tonumber(used or '0')
local amount = tonumber(ARGV[9])
local id = ARGV[12]
if not used or used < 0 or used ~= math.floor(used) then return -1 end
if used + amount > tonumber(ARGV[10]) then return 0 end
if redis.call('HEXISTS', KEYS[6], id) == 1 then return -1 end
for i = 1, 3 do
  if redis.call('ZADD', KEYS[i], 'NX', ms, id) ~= 1 then return -1 end
  redis.call('EXPIRE', KEYS[i], i == 3 and 3601 or 61)
end
for i = 4, 5 do
  redis.call('INCR', KEYS[i])
  redis.call('EXPIREAT', KEYS[i], tonumber(ARGV[i == 5 and 3 or 2]) + 60)
end
redis.call('HSET', KEYS[6], 'used', used + amount, id, amount)
redis.call('EXPIREAT', KEYS[6], tonumber(ARGV[3]) + 60)
return 1`;

// A single write consumes the reservation and records monthly usage exactly once.
const settleScript = `
local key = KEYS[1]
local amount = tonumber(redis.call('HGET', key, ARGV[1]))
local used = tonumber(redis.call('HGET', key, 'used'))
if not amount or amount <= 0 or not used or used < amount then return -1 end
local input = tonumber(redis.call('HGET', key, 'input') or '0')
local output = tonumber(redis.call('HGET', key, 'output') or '0')
redis.call('HSET', key, ARGV[1], 0, 'used', used - amount + tonumber(ARGV[2]),
  'input', input + tonumber(ARGV[3]), 'output', output + tonumber(ARGV[4]))
return 1`;

export function reservation(settings: Settings, ip: string, now = Date.now()) {
  const id = createHmac("sha256", Buffer.from(settings.secret, "hex")).update(network(ip)).digest("hex");
  const prefix = settings.local ? "{conversation-dev}:" : "{conversation}:";
  const offset = 9 * 3600;
  const day = Math.floor((now / 1000 + offset) / 86400) * 86400 - offset;
  const date = new Date(now + offset * 1000);
  const monthEnd = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) / 1000 - offset;
  return ["EVAL", script, "6", prefix + "minute:" + id, prefix + "global:minute", prefix + "global:hour",
    prefix + "day:" + day, prefix + "month:" + monthEnd, prefix + "budget:" + monthEnd,
    day, day + 86400, monthEnd, limits.ipMinute, limits.siteMinute,
    settings.budgetOnly ? limits.budgetOnlyHour : limits.siteHour,
    limits.siteDay, limits.siteMonth, hold, budget.monthly, settings.budgetOnly ? 1 : 0, randomUUID()].map(String);
}

async function execute(settings: Settings, command: string[]) {
  const response = await fetch(settings.url, {
    method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(3000),
    headers: { Authorization: "Bearer " + settings.token, "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  if (!response.ok) return;
  const data = await response.json();
  if (data && typeof data === "object" && !("error" in data)) return data.result;
}

export function conversationGuard(settings: Settings, ip: string | null): ConversationGuard {
  return {
    async reserve() {
      if (!ip || settings.model !== budget.model) return "unavailable";
      try {
        const command = reservation(settings, ip);
        const result = await execute(settings, command);
        if (result === 0) return "limited";
        if (result !== 1) return "unavailable";
        const key = command[8];
        const id = command[command.length - 1];
        return {
          async settle({ input, output }) {
            if (![input, output].every(n => Number.isSafeInteger(n) && n > 0)) return;
            const cost = input * budget.inputRate + output * budget.outputRate;
            if (!Number.isSafeInteger(cost)) return;
            await execute(settings, ["EVAL", settleScript, "1", key, id, String(cost), String(input), String(output)]);
          },
        };
      } catch {
        return "unavailable";
      }
    },
  };
}
