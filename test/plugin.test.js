// kilo plugin offline unit tests — mock host contract + all engine endpoints
// redirected to a local server (same ALLVARS isolation pattern as pi-ext.test.js).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

const ALLVARS = ["FS_ALIYUN_MCP_URL","FS_ANYSEARCH_URL","FS_BAIDU_CHAT_URL","FS_BAIDU_WEB_URL","FS_BING_URL","FS_BOCHA_URL","FS_DDG_HTML_URL","FS_DDG_LITE_URL","FS_DOUBAO_SEARCH_URL","FS_EXA_MCP_URL","FS_EXA_URL","FS_FIRECRAWL_URL","FS_JINA_URL","FS_KEENABLE_MCP_URL","FS_KEENABLE_URL","FS_METASO_URL","FS_OUTCRAWL_URL","FS_PARALLEL_MCP_URL","FS_PARALLEL_URL","FS_SERP_BAIDU_BASE","FS_SERP_SO","FS_SERP_SOGOU_BASE","FS_SERP_TOUTIAO_BASE","FS_SERP_WECHAT_BASE","FS_SERPBASE_URL","FS_SERPER_URL","FS_SERPLY_URL","FS_TAVILY_URL","FS_TINYFISH_MCP_URL","FS_TINYFISH_URL","FS_YOUCOM_FREE_URL","FS_YOUCOM_URL","FS_ZHIHU_MCP_URL","FS_ZHIPU_URL"];

const BING_HTML = `<html><body><ol id="b_results">
<li class="b_algo"><h2><a href="https://example.com/one">opencode result one</a></h2><p>opencode snippet one padding text here</p></li>
<li class="b_algo"><h2><a href="https://example.org/two">opencode result two</a></h2><p>opencode snippet two more padding</p></li>
</ol>${"<!-- chrome -->".repeat(120)}</body></html>`;

const DDG_HTML = `<html><head><!--${"x".repeat(1500)}</head><body>
<div class="result results_links"><div><div>
<a class="result__a" href="/l/?uddg=https%3A%2F%2Fexample.com%2Fopencode-ddg">opencode agent</a>
<a class="result__snippet" href="#">the opencode agent for terminal</a>
</div></div></div>
<div class="result results_links"><div><div>
<a class="result__a" href="//plain.example.com/x">second opencode result</a>
<a class="result__snippet" href="#">more opencode stuff</a>
</div></div></div>
</body></html>`;

const ANYSEARCH_JSON = { code: 0, data: { results: [
  { url: "https://example.com/as1", title: "anysearch opencode", snippet: "anysearch opencode snippet" },
] } };

let server, base, bingDead = false;

function route(req, res) {
  const path = new URL(req.url, "http://x").pathname;
  const json = (o, c = 200) => { res.writeHead(c, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  const html = (s, c = 200) => { res.writeHead(c, { "content-type": "text/html" }); res.end(s); };
  if (path.startsWith("/bing")) return bingDead ? json({ error: "boom" }, 500) : html(BING_HTML);
  if (path.startsWith("/ddg")) return html(DDG_HTML);
  if (path.startsWith("/anysearch")) return json(ANYSEARCH_JSON);
  if (path.startsWith("/page")) return html(`<html><body><article><h1>Fetched Page</h1><p>${"lorem ipsum dolor sit amet ".repeat(30)}</p></article></body></html>`);
  return html("<html><body>empty</body></html>");
}

before(async () => {
  server = http.createServer(route);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
  process.env.FS_CACHE_DIR = `/tmp/kilo-test-cache-${server.address().port}`;
  const map = {
    FS_BING_URL: "/bing", FS_DDG_HTML_URL: "/ddg", FS_DDG_LITE_URL: "/ddg",
    FS_ANYSEARCH_URL: "/anysearch", FS_BOCHA_URL: "/anysearch",
  };
  for (const v of ALLVARS) process.env[v] = `${base}${map[v] ?? "/empty"}`;
  for (const v of ["HTTP_PROXY","HTTPS_PROXY","http_proxy","https_proxy","ALL_PROXY","all_proxy"]) delete process.env[v];
});
after(() => {
  server.close();
  for (const v of ALLVARS) delete process.env[v];
});

async function loadTools() {
  const mod = await import("../index.js");
  const plugin = await mod.default();
  return plugin.tool;
}
const ctx = { abort: new AbortController().signal };

test("plugin registers the free_search/free_fetch/free_search_test trio", async () => {
  const tools = await loadTools();
  assert.deepEqual(Object.keys(tools).sort(), ["free_fetch", "free_search", "free_search_test"]);
  for (const t of Object.values(tools)) {
    assert.ok(t.description && t.description.length > 20, "description present");
    assert.ok(t.args && typeof t.args === "object", "args schema present");
    assert.equal(typeof t.execute, "function");
  }
});

test("free_search executes fallback search and formats served-by results", async () => {
  const tools = await loadTools();
  const out = await tools.free_search.execute({ query: "opencode" }, ctx);
  assert.match(out, /\[served by \w+\]/);
  assert.match(out, /example\.(com|org)/);
}, 30000);

test("free_search timeRange arg flows through without error", async () => {
  const tools = await loadTools();
  const out = await tools.free_search.execute({ query: "opencode weekly", timeRange: "week" }, ctx);
  assert.match(out, /\[served by \w+\]/);
  assert.match(out, /example\.(com|org)/);
}, 30000);

test("free_search all:true returns consensus fan-out with per-engine sections", async () => {
  const tools = await loadTools();
  const out = await tools.free_search.execute({ query: "opencode", all: true }, ctx);
  assert.match(out, /Consensus fan-out/);
  assert.match(out, /## \w+ — /);
}, 60000);

test("free_search empty query throws readable error, never hangs", async () => {
  const tools = await loadTools();
  await assert.rejects(tools.free_search.execute({ query: "" }, ctx), /query is required/);
});

test("free_search fallback note surfaces when preferred engine dies", async () => {
  const tools = await loadTools();
  bingDead = true;
  try {
    const out = await tools.free_search.execute({ query: "opencode agent" }, ctx);
    assert.match(out, /\[served by \w+ — Note: bing/);
    assert.match(out, /example\.(com|org)/);
  } finally {
    bingDead = false;
  }
}, 30000);

test("free_search_test pinned engine reports ok line offline", async () => {
  const tools = await loadTools();
  const out = await tools.free_search_test.execute({ engine: "bing" }, ctx);
  assert.match(out, /Engine probe \(1 target/);
  assert.match(out, /- bing: ok · \d+ result\(s\) · \d+ms/);
}, 30000);

test("free_search_test unpinned run emits per-engine status lines", async () => {
  const tools = await loadTools();
  const out = await tools.free_search_test.execute({}, ctx);
  assert.match(out, /Engine probe \(\d+ target/);
  assert.match(out, /- bing: ok · /);
  assert.match(out, /- \w+: (ok|failed|skipped) · /);
}, 60000);

test("free_fetch extracts content from html endpoint", async () => {
  const tools = await loadTools();
  const out = await tools.free_fetch.execute({ url: `${base}/page` }, ctx);
  assert.match(out, /^Fetched: /);
  assert.match(out, /lorem ipsum/);
}, 30000);

test("free_fetch bad url returns readable failure, never throws", async () => {
  const tools = await loadTools();
  const out = await tools.free_fetch.execute({ url: "http://127.0.0.1:1/unreachable" }, ctx);
  assert.match(out, /^fetch failed: /);
}, 30000);
