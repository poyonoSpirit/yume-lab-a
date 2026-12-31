import test from "node:test";
import assert from "node:assert/strict";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { reservation, conversationGuard } from "../../infrastructure/persistence/conversationGuard.ts";
import { respondToUser } from "../../application/conversation/use-cases/respondToUser.ts";

import { tokenUsage } from "../../infrastructure/gemini/conversationSearch.ts";
import { budget, hold } from "../../domain/conversation/limits.ts";

test("tool input and thinking are charged only with consistent counts", () => {
  const usage = { promptTokenCount: 100, toolUsePromptTokenCount: 15, candidatesTokenCount: 20,
    thoughtsTokenCount: 5, totalTokenCount: 140 };
  assert.deepEqual(tokenUsage(usage), { input: 115, output: 25 });
  assert.equal(tokenUsage({ ...usage, totalTokenCount: 139 }), undefined);
  assert.equal(tokenUsage(undefined), undefined);
});

const settings = { budgetOnly: false, model: budget.model, url: "https://example.invalid", token: "test", secret: "ab".repeat(32), local: false };
const ip = "192.0.2.1";
const input = { text: "hello", history: [] };
const midnight = Date.UTC(new Date().getUTCFullYear() + 2, 0, 1, -9);

test("canonical networks, HMAC and JST periods", () => {
  const key = (address: string) => reservation(settings, address)[3];
  assert.equal(key(ip), key("::ffff:192.0.2.1"));
  assert.equal(key("2001:db8::1"), key("2001:0db8:0:0:3::2"));
  assert.notEqual(key("2001:db8:1::"), key("2001:db8::"));
  assert.throws(() => key(ip + ", " + ip));
  assert(!key(ip).includes(ip));
  assert.notEqual(key(ip), reservation({ ...settings, secret: "cd".repeat(32) }, ip)[3]);
  const before = reservation(settings, ip, midnight - 1);
  const after = reservation(settings, ip, midnight);
  assert.equal(before[3], after[3]);
  assert.equal(before[10], after[9]);
  assert.equal(before[11], after[9]);
  for (const i of [6, 7, 8]) assert.notEqual(before[i], after[i]);
});

test("only a valid request and explicit reservation may invoke generation", async t => {
  let generated = 0;
  const gateway = { async generateReply() { generated++; return { text: "ok" }; } };
  const run = (address: string | null = ip, value: unknown = input) =>
    respondToUser(value, "preset", gateway, conversationGuard(settings, address));
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  assert.equal((await run(null)).error, "unavailable");
  assert.equal((await run(ip, { ...input, text: "x".repeat(2001) })).error, "invalid");
  assert.equal((await run(ip, { ...input, history: Array(7).fill({ user: "x", poyon: "x" }) })).error, "invalid");
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal((await run()).error, "unavailable");
  for (const body of [{ error: "ERR max requests limit exceeded" }, { result: -1 }, { result: "1" }, {}, null]) {
    fetch.mock.mockImplementation(async () => Response.json(body));
    assert.equal((await run()).error, "unavailable");
  }
  fetch.mock.mockImplementation(async () => Response.json({ result: 1 }, { status: 429 }));
  assert.equal((await run()).error, "unavailable");
  fetch.mock.mockImplementation(async () => Response.json({ result: 0 }));
  assert.equal((await run()).error, "limited");
  assert.equal(generated, 0);
  fetch.mock.mockImplementation(async () => Response.json({ result: 1 }));
  await run(ip, { ...input, text: "x".repeat(2000) });
  assert.equal(generated, 1);
});

// Set REDIS_BIN to a directory containing redis-server and redis-cli for this isolated integration test.
const bin = process.env.REDIS_BIN;
test("Redis EVAL serializes competing clients at every ceiling", { skip: !bin }, async t => {
  const dir = mkdtempSync(join(tmpdir(), "guard-"));
  const socket = join(dir, "redis.sock");
  const server = spawn(join(bin!, "redis-server"), ["--port", "0", "--unixsocket", socket,
    "--save", "", "--appendonly", "no", "--dir", dir], { stdio: "ignore", env: { ...process.env, LC_ALL: "C" } });
  t.after(() => { server.kill(); rmSync(dir, { recursive: true, force: true }); });
  const cli = async (...args: string[]) => (await promisify(execFile)(join(bin!, "redis-cli"),
    ["-s", socket, "--raw", ...args])).stdout.trim();
  for (let i = 0; i < 50 && await cli("PING").catch(() => "") !== "PONG"; i++) await wait(20);
  const keys = reservation(settings, ip);
  const flexible = { ...settings, budgetOnly: true };
  const race = async (expected: number, mode = settings) => {
    const replies = await Promise.all(Array.from({ length: 12 }, () => cli(...reservation(mode, ip))));
    assert.equal(replies.filter(r => r === "1").length, expected);
    assert.equal(replies.filter(r => r === "0").length, 12 - expected);
  };
  await race(10);
  assert.equal(await cli("GET", keys[6]), "10");
  for (const [index, limit] of [[6, 50], [7, 500]]) {
    await cli("FLUSHDB");
    await cli("SET", keys[index], String(limit - 1));
    await race(1);
    assert.equal(await cli("GET", keys[index]), String(limit));
  }
  await cli("FLUSHDB");
  await cli("SET", keys[7], "500");
  await cli("SET", keys[6], "50");
  await race(10, flexible);
  assert.equal(await cli("GET", keys[6]), "60");
  assert.equal(await cli("GET", keys[7]), "510");
  assert.equal(await cli(...reservation(settings, "192.0.2.2")), "0");
  await cli("FLUSHDB");
  await cli("SET", keys[7], "-1");
  assert.equal(await cli(...keys), "-1");
  await cli("FLUSHDB");
  for (const [index, limit, mode] of [[4, 20, settings], [5, 60, settings],
    [4, 20, flexible], [5, 75, flexible]] as const) {
    await cli("FLUSHDB");
    const now = (await cli("TIME")).split("\n")[0];
    for (let i = 1; i < limit; i++) await cli("ZADD", keys[index], now + "000", String(i));
    await race(1, mode);
  }
  await cli("FLUSHDB");
  await cli("HSET", keys[8], "used", String(budget.monthly - hold));
  await race(1, flexible);
  await race(0, settings);
  assert.equal(await cli("HGET", keys[8], "used"), String(budget.monthly));
  await cli("FLUSHDB");
  t.mock.method(globalThis, "fetch", async (_url: string, options: RequestInit) =>
    Response.json({ result: Number(await cli(...JSON.parse(String(options.body)))) }));
  const guard = conversationGuard(flexible, ip);
  const receipt = await guard.reserve();
  assert(typeof receipt !== "string");
  assert.equal(await cli("HGET", keys[8], "used"), String(hold));
  await Promise.all([1, 2].map(() => receipt.settle({ input: 5000, output: 300 })));
  assert.equal(await cli("HGET", keys[8], "used"), "272000");
  assert.equal(await cli("HGET", keys[8], "input"), "5000");
  assert.equal(await cli("GET", keys[7]), "1");
  await cli("FLUSHDB");
  const at = (ms: number) => {
    const args = reservation(settings, ip, ms);
    args[1] = args[1].replace("redis.call('TIME')", "{" + Math.floor(ms / 1000) + "," + ms % 1000 * 1000 + "}");
    return cli(...args);
  };
  for (let i = 0; i < 10; i++) assert.equal(await at(midnight - 1), "1");
  assert.equal(await at(midnight), "0");
  assert.equal(await at(midnight + 59999), "1");
  await cli("FLUSHDB");
  for (let i = 0; i < 11; i++) assert.equal(await at(midnight + i * 60000), "1");
});

test("settlement failure preserves the answer without another generation or exposing usage", async () => {
  let calls = 0;
  const usage = { input: 3000, output: 100 };
  const recorded: unknown[] = [];
  const gateway = { async generateReply() { calls++; return { text: "ok", usage }; } };
  const receipt = { async settle(value: unknown) { recorded.push(value); throw Error("offline"); } };
  const guard = { async reserve() { return receipt; } };
  assert.deepEqual(await respondToUser(input, "preset", gateway, guard),
    { reply: { role: "poyon", kind: "text", text: "ok" } });
  assert.equal(calls, 1);
  assert.deepEqual(recorded, [usage]);
  await respondToUser(input, "preset", { async generateReply() { return { error: "timeout" }; } }, guard);
  assert.equal(recorded.length, 1);
  assert.equal(await conversationGuard({ ...settings, model: "unpriced" }, ip).reserve(), "unavailable");
});
