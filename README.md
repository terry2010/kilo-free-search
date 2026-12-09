# free-search for Kilo Code

**Zero-config web search for Kilo Code.** 25 keyless engines with failure-aware fallback, cross-engine consensus verification, page fetching, and live engine health probes. No API key. No account. Works with any model. *(Unofficial community integration, not affiliated with Kilo/Anaconda.)*

## Install

Kilo supports MCP servers natively — no plugin needed. Add to your project's `.kilo/kilo.json` (or global `~/.config/kilo/kilo.json`) under the `mcp` key:

```json
{
  "mcp": {
    "free-search": { "command": "npx", "args": ["-y", "free-mcp-search"] }
  }
}
```

Requires Node.js — the server runs via `npx -y free-mcp-search`. Marketplace submission for one-click install is pending.

## What you get

| Tool | What it does |
|---|---|
| `free_search` | Web search across 25 keyless engines with failure-aware fallback. `engine: "all"` for **consensus-ranked fan-out** — URLs confirmed by multiple independent engines rank higher. |
| `free_fetch` | Fetch any URL → clean markdown. |
| `free_search_test` | Live probe: per-engine latency, results, failure classes. |

## Why, when Kilo has built-in websearch?

- **Consensus** — built-in websearch is one pipeline; it can't answer "how many independent engines agree?"
- **Model-neutral** — works whatever model you route, including local and non-US models.
- **Failure transparency** — see which engines are healthy right now instead of silent degradation.

## Honest limitations

Consensus favors established pages; freshness is inherited from public indexes; keyless engines get soft-banned routinely — the fallback chain routes around it.

Part of the [free-search family](https://github.com/terry2010/free-search). MIT licensed.
