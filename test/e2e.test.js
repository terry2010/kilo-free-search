// kilo-free-search LIVE e2e — load plugin module, capture registered tools,
// execute them against the live network. Run: npm run test:e2e
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.FS_CACHE_DIR = mkdtempSync(join(tmpdir(), "fs-e2e-kilo-"));
const { default: FreeSearchPlugin } = await import("../index.js");

async function loadTools() {
  const plugin = await FreeSearchPlugin();
  assert.ok(plugin?.tool, "plugin export produced no tool registry");
  return plugin.tool;
}

test("e2e plugin registers the free_search/free_fetch/free_search_test trio", async () => {
  const tools = await loadTools();
  const names = Object.keys(tools).sort();
  assert.deepEqual(names, ["free_fetch", "free_search", "free_search_test"], `tool roster: ${names}`);
  for (const [name, t] of Object.entries(tools)) {
    assert.ok(typeof t.execute === "function", `${name} missing execute()`);
    assert.ok(typeof t.description === "string" && t.description.length > 30, `${name} description thin`);
  }
});

test("e2e free_search executes live and returns real results", { timeout: 90000 }, async () => {
  const tools = await loadTools();
  const ctx = { abort: new AbortController().signal };
  const out = await tools.free_search.execute({ query: "python latest stable release version" }, ctx);
  const text = typeof out === "string" ? out : JSON.stringify(out);
  assert.ok(/https?:\/\//.test(text), `no URLs in output: ${text.slice(0, 200)}`);
  console.log(`  [e2e] kilo free_search output ${text.length} chars`);
});

test("e2e free_fetch executes live on example.com", { timeout: 60000 }, async () => {
  const tools = await loadTools();
  const ctx = { abort: new AbortController().signal };
  const out = await tools.free_fetch.execute({ url: "https://example.com" }, ctx);
  const text = typeof out === "string" ? out : JSON.stringify(out);
  assert.ok(/documentation examples|example domain/i.test(text), `fetch output wrong: ${text.slice(0, 150)}`);
  const out2 = await tools.free_fetch.execute({ url: "https://httpbin.org/html" }, ctx);
  const text2 = typeof out2 === "string" ? out2 : JSON.stringify(out2);
  assert.ok(/moby-?dick|herman melville/i.test(text2), `atypical-page fetch wrong: ${text2.slice(0, 150)}`);
});

test("e2e free_search_test reports engine health matrix", { timeout: 120000 }, async () => {
  const tools = await loadTools();
  const ctx = { abort: new AbortController().signal };
  const out = await tools.free_search_test.execute({}, ctx);
  const text = typeof out === "string" ? out : JSON.stringify(out);
  assert.ok(/bing|ddg|keenable|tavily/i.test(text), `probe output missing engines: ${text.slice(0, 150)}`);
  const okIds = new Set([...text.matchAll(/^- (\w[\w-]*): ok ·/gm)].map((m) => m[1]));
  const inactiveIds = new Set([...text.matchAll(/^- (\w[\w-]*): (?:cooling down|not usable)/gm)].map((m) => m[1]));
  for (const id of inactiveIds) assert.ok(!okIds.has(id), `${id} reported both ok and inactive — false-alive masking!`);
  assert.ok(okIds.size >= 1, "probe reported zero ok engines — fleet fully dead?");
  const statusLines = [...text.matchAll(/^- \w[\w-]*: (?:ok|failed|skipped) ·/gm)];
  assert.ok(statusLines.length >= 5, `probe exercised only ${statusLines.length} engines — coverage regression`);
});

test("e2e free_search fan-out: all:true returns consensus breakdown live", { timeout: 120000 }, async () => {
  const tools = await loadTools();
  const ctx = { abort: new AbortController().signal };
  const out = await tools.free_search.execute({ query: "opencode", all: true }, ctx);
  const text = typeof out === "string" ? out : JSON.stringify(out);
  assert.ok(text.length > 100, `fan-out output thin: ${text.slice(0, 150)}`);
  console.log(`  [e2e] kilo fan-out output ${text.length} chars`);
});
