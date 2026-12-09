// kilo-free-search — native Kilo CLI plugin (v0 legacy contract).
// Registers free_search / free_fetch / free_probe as first-class tools,
// powered by free-search-core's 25 keyless engines with failure-aware fallback.
// No MCP server, no spawn, no API key — everything runs in-process.
import { z } from "zod";
import { createScheduler, normalizeConfig, fetchPage } from "free-search-core";

function fmtSearch(result) {
  const head = result.note ? `[served by ${result.engine} — ${result.note}]\n\n` : `[served by ${result.engine}]\n\n`;
  const body = result.sources
    .map((s, i) => `${i + 1}. ${s.title ?? "(no title)"}\n   ${s.url}${s.snippet ? `\n   ${s.snippet}` : ""}${s.publishedAt ? `\n   published: ${s.publishedAt}` : ""}`)
    .join("\n\n");
  return head + (body || "(no results)");
}

export default async function FreeSearchPlugin() {
  const cfg = normalizeConfig({});
  const scheduler = createScheduler({ logger: console });

  async function probeOne(id) {
    const capMs = Number(process.env.FS_PROBE_CAP_MS) > 0 ? Number(process.env.FS_PROBE_CAP_MS) : 20000;
    let timer;
    const capped = new Promise((resolve) => {
      timer = setTimeout(
        () => resolve({ engine: id, ok: false, error: `probe timeout (>${Math.round(capMs / 1000)}s)`, class: "transient", ms: capMs }),
        capMs,
      );
    });
    try {
      return await Promise.race([scheduler.testEngine(id, cfg), capped]);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    tool: {
      free_search: {
        description:
          "Search the web across 25 keyless engines with automatic failure-aware fallback — no API key, works in any network. " +
          "Use for current facts, versions, news, documentation. For correctness-critical facts, call with all=true to fan out across engines and cross-check consensus.",
        args: {
          query: z.string().describe("search query — be specific, include version numbers or dates when relevant"),
          all: z.boolean().optional().describe("fan out to all healthy engines and return per-engine results for consensus verification (slower, use only when correctness is critical)"),
          timeRange: z.enum(["24h", "week", "month", "year"]).optional().describe("restrict to recent results when the query is time-sensitive"),
        },
        async execute(args, ctx) {
          const input = { query: args.query, cfg, signal: ctx.abort };
          if (args.timeRange) input.timeRange = args.timeRange;
          if (args.all === true) {
            const fanout = await scheduler.searchAll(input);
            const sections = fanout.engines.map((e) => {
              if (!e.ok) return `## ${e.engine} — failed: ${e.error}${e.class ? ` [${e.class}]` : ""}`;
              const lines = e.sources.slice(0, 5).map((s, i) => `${i + 1}. ${s.title ?? "(no title)"}\n   ${s.url}${s.snippet ? `\n   ${s.snippet}` : ""}`).join("\n");
              return `## ${e.engine} — ${e.count} result(s) in ${e.ms}ms\n${lines || "(no results)"}`;
            });
            return `Consensus fan-out for "${args.query}" across ${fanout.engines.length} engine(s):\n\n` + sections.join("\n\n");
          }
          const result = await scheduler.search(input);
          return fmtSearch(result);
        },
      },

      free_fetch: {
        description:
          "Fetch a web page and extract its main text content — no API key, no browser. Use to read articles, docs, release notes found via free_search or given directly as a URL.",
        args: {
          url: z.string().url().describe("the page URL to fetch"),
        },
        async execute(args, ctx) {
          const page = await fetchPage(args.url, { cfg, signal: ctx.abort });
          if (!page.ok) return `fetch failed: ${page.error ?? "unknown error"}${page.class ? ` [${page.class}]` : ""}`;
          const text = (page.text ?? "").slice(0, 12000);
          return `# ${page.title ?? args.url}\n${page.finalUrl && page.finalUrl !== args.url ? `(redirected to ${page.finalUrl})\n` : ""}\n${text}`;
        },
      },

      free_probe: {
        description:
          "Live health probe of the search engine chain: which engines work in the current network right now — per-engine latency, result counts, failure classes. Pass engine to probe one, omit to probe all usable engines in parallel.",
        args: {
          engine: z.string().optional().describe("probe a single engine id; omit for all"),
        },
        async execute(args) {
          const single = typeof args.engine === "string" && args.engine.trim() ? args.engine.trim() : null;
          const states = scheduler.status(cfg);
          const targets = single ? [{ id: single }] : states.filter((st) => st.usable);
          const results = await Promise.all(targets.map((t) => probeOne(t.id)));
          const lines = results.map((r) =>
            r.ok
              ? `- ${r.engine}: ok · ${r.count} result(s) · ${r.ms}ms`
              : `- ${r.engine}: ${r.skipped ? "skipped" : "failed"} · ${r.error ?? "unknown error"}${r.class ? ` [${r.class}]` : ""}`,
          );
          const summary = states
            .filter((st) => st.cooling || (!st.usable && st.keyless))
            .map((st) => `- ${st.id}: ${st.cooling ? "cooling down" : "not usable (disabled/missing config)"}`);
          return [`Engine probe (${results.length} target(s), parallel, 20s cap)`, ...lines, ...(summary.length ? ["", "Inactive:", ...summary] : [])].join("\n");
        },
      },
    },
  };
}
