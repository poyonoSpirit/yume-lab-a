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

const settings = { url: "https://example.invalid", token: "test", secret: "ab".repeat(32), local: false };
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
  assert.equal(before[8], after[7]);
  assert.equal(before[9], after[7]);
  for (const i of [4, 5, 6]) assert.notEqual(before[i], after[i]);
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
  const race = async (expected: number) => {
    const replies = await Promise.all(Array.from({ length: 12 }, () => cli(...reservation(settings, ip))));
    assert.equal(replies.filter(r => r === "1").length, expected);
    assert.equal(replies.filter(r => r === "0").length, 12 - expected);
  };
  await race(3);
  assert.equal(await cli("GET", keys[6]), "3");
  for (const [index, limit] of [[4, 10], [5, 50], [6, 500]]) {
    await cli("FLUSHDB");
    await cli("SET", keys[index], String(limit - 1));
    await race(1);
    assert.equal(await cli("GET", keys[index]), String(limit));
  }
  await cli("SET", keys[6], "-1");
  assert.equal(await cli(...keys), "-1");
  await cli("FLUSHDB");
  const at = (ms: number) => {
    const args = reservation(settings, ip, ms);
    args[1] = args[1].replace("redis.call('TIME')", "{" + Math.floor(ms / 1000) + "," + ms % 1000 * 1000 + "}");
    return cli(...args);
  };
  for (let i = 0; i < 3; i++) assert.equal(await at(midnight - 1), "1");
  assert.equal(await at(midnight), "0");
  assert.equal(await at(midnight + 59999), "1");
});
