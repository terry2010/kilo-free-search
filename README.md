# free-search for Kilo Code

[![npm](https://img.shields.io/npm/v/kilo-free-search)](https://www.npmjs.com/package/kilo-free-search)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![engines](https://img.shields.io/badge/keyless%20engines-25-blue)](https://github.com/terry2010/free-search-core)
[![llms.txt](https://img.shields.io/badge/llms.txt-agent--readable-purple)](llms.txt)


**Zero-config web search for Kilo CLI & VS Code extension.** 25 keyless engines with failure-aware fallback, cross-engine consensus verification, page fetching, and live engine health probes. No API key. No account. Works with any model — including fully local ones. *(Unofficial community integration, not affiliated with Kilo/Anaconda.)*

## Install (native plugin — recommended)

Kilo loads plugins straight from npm. Add one line to `~/.config/kilo/kilo.jsonc` (global) or `.kilo/kilo.json` (project):

```jsonc
{
  "plugin": ["kilo-free-search"]
}
```

That's it — next `kilo` run downloads and registers the tools automatically. Requires Node.js 20+. Omit `@version` to track latest; pin `kilo-free-search@x.y.z` only for a frozen snapshot.

### Managing plugins in Kilo (read this)

Kilo's plugin system is young: **there is no `kilo plugin` command and no `/plugin` UI**. The config file *is* the manager:

| Operation | How |
|---|---|
| Install | add the entry to the `plugin` array |
| Uninstall | remove the entry |
| Enable/disable | no toggle exists — presence in the array *is* the switch |
| Upgrade | bump the version string (or omit `@version` to track latest) |
| Verify | `kilo run "which search engines are alive in my network"` — the probe tool answering means the plugin is live |

### Alternative: MCP server

If you prefer MCP (or are auditing the difference), the same engine chain is available as an MCP server — merge under the `mcp` key:

```jsonc
{
  "mcp": {
    "free-search": { "command": "npx", "args": ["-y", "@free-search/mcp"] }
  }
}
```

The native plugin is the better integration on Kilo: first-class bare tool names, in-process execution (no spawn, no npx cold-start cost). Don't enable both at once — the tools would be registered twice.

## What you get

| Tool | What it does |
|---|---|
| `free_search` | Web search across 25 keyless engines with failure-aware fallback. `all: true` fans out across engines for consensus verification — reserve for correctness-critical facts. `timeRange` for time-sensitive queries. |
| `free_fetch` | Fetch any URL → extracted main text. |
| `free_search_test` | Live probe: per-engine latency, result counts, failure classes. |

## Why, when Kilo has built-in websearch?

- **Off by default where it matters** — built-in `websearch` is only auto-enabled for Kilo's own provider; with third-party or **local models it's off**, and enabling it requires an Exa/Parallel key or a Kilo account. free-search needs neither.
- **Consensus** — built-in websearch is one pipeline; it can't answer "how many independent engines agree?"
- **Quota firewall** — searches consume no account quota, ever.
- **Transparency** — per-engine probe diagnostics (`free_search_test`) show exactly which engines work in your network right now.

## Local / offline stack

Pairs naturally with local models (Ollama, LM Studio, or any OpenAI-compatible endpoint — configure under `provider` in the same config file): local inference + keyless search = a complete agent environment with zero cloud dependency for retrieval.

## Family

Part of the [free-search](https://github.com/terry2010/free-search) family — one keyless engine layer (`free-search-core`), many ways to use it:

- [free-search](https://www.npmjs.com/package/free-search) — flagship CLI + `--mcp`
- [@free-search/mcp](https://www.npmjs.com/package/@free-search/mcp) — canonical MCP shell (all family plugins wrap it)
- [free-mcp-search](https://www.npmjs.com/package/free-mcp-search) / [@websearch/mcp](https://www.npmjs.com/package/@websearch/mcp) — MCP shell siblings
- [free-search-cli](https://www.npmjs.com/package/free-search-cli) / [free-web-search](https://www.npmjs.com/package/free-web-search) / [@websearch/cli](https://www.npmjs.com/package/@websearch/cli) — CLI packages
- [opencode-free-search](https://www.npmjs.com/package/opencode-free-search) / [pi-free-search](https://www.npmjs.com/package/pi-free-search) — native plugin siblings
- Host plugins on GitHub: claude-free-search (Claude Code + Codex/Grok marketplaces), copilot/junie/cline/cursor/vibe-free-search

## License

MIT
