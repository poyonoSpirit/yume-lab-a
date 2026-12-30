import test from "node:test";
import assert from "node:assert/strict";
import { conversationConfig, readAnswer } from "../../infrastructure/gemini/conversationSearch.ts";

const metadata = {
  groundingChunks: [{ retrievedContext: { text: "# Sample\n\n公開資料の本文です。\n二行目です。" } }],
  groundingSupports: [{ groundingChunkIndices: [0] }],
};

test("conversation targets only the configured store with the existing limits", () => {
  const store = "fileSearchStores/test";
  const signal = new AbortController().signal;
  const config = conversationConfig(store, signal, "TEST_PERSONA");
  assert.match(String(config.systemInstruction), /^TEST_PERSONA[\s\S]*file_search/);
  assert.deepEqual(config.tools, [{ fileSearch: { fileSearchStoreNames: [store] } }]);
  assert.equal(config.abortSignal, signal);
  assert.equal(config.maxOutputTokens, 1024);
});

test("only retrieved passages can be returned as a source answer", () => {
  const body = "公開資料の本文です。\n二行目です。";
  assert.deepEqual(readAnswer(body, metadata),
    { text: body, outcome: "grounded", chunks: 1, supports: 1 });
  assert.equal(readAnswer(body).outcome, "unknown");
  assert.equal(readAnswer(body + "\n未確認の主張", metadata).outcome, "unknown");
  assert.equal(readAnswer("UNKNOWN", metadata).outcome, "unknown");
  assert.equal(readAnswer("未確認の主張", metadata).outcome, "unknown");
  assert.equal(readAnswer("引用", { groundingChunks: [{}] }).outcome, "unknown");
});

test("greetings can omit evidence and resource names stay private", () => {
  assert.equal(readAnswer("CHAT\nこんにちは").text, "こんにちは");
  assert.equal(readAnswer("CHAT\nfileSearchStores/private").outcome, "unknown");
  assert.equal(readAnswer("CHAT\nssot-" + "a".repeat(32)).outcome, "unknown");
});

test("attribution must reference both the answer and a nonempty retrieved chunk", () => {
  const result = readAnswer("確認済み。未確認。", {
    groundingChunks: [{}, { retrievedContext: { text: "資料の原文" } }],
    groundingSupports: [
      { segment: { text: "確認済み。" }, groundingChunkIndices: [1] },
      { segment: { text: "未確認。" }, groundingChunkIndices: [0] },
      { segment: { text: "回答にない文" }, groundingChunkIndices: [1] },
    ],
  });
  assert.equal(result.text, "確認済み。");
  assert.equal(result.chunks, 1);
  assert.equal(readAnswer("CHAT\n架空の主張", metadata).outcome, "unknown");
});
