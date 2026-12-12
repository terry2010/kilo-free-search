# Install kilo-free-search (agent guide)

Native Kilo CLI plugin — keyless multi-engine web search as first-class tools (`free_search` / `free_fetch` / `free_search_test`). No API key, no account, in-process execution.

## Step 1 — check prerequisites

```bash
node --version          # needs >= 20
kilo --version          # Kilo CLI must be installed
```

If either is missing, tell the user and stop.

## Step 2 — add the plugin

Edit `~/.config/kilo/kilo.jsonc` (global) or `.kilo/kilo.json` (project):

```jsonc
{
  "plugin": ["kilo-free-search"]
}
```

- Omit `@version` to track latest automatically (recommended)
- Pin `kilo-free-search@x.y.z` only for a frozen snapshot
- Kilo has no `kilo plugin` command — the config file is the manager: presence in the array = enabled

## Step 3 — verify

```bash
kilo run "which search engines are alive in my network"
```

The `free_search_test` probe tool answering with per-engine status lines = plugin is live. First run downloads the npm package — cold start can take 30-60s.

## MCP alternative (if the user prefers MCP)

```jsonc
{
  "mcp": {
    "free-search": { "command": "npx", "args": ["-y", "@free-search/mcp"] }
  }
}
```

Don't enable both plugin and MCP — the tools would register twice.

## Troubleshooting

- Tools missing → check the `plugin` array entry has no typos; restart kilo; confirm Node >= 20
- Search returns nothing → run `kilo run "probe search engines"` to see which engines are alive in the current network; proxy env (`HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY`) is honored
- Want a different model stack → pairs with local models (Ollama/LM Studio via `provider` config); built-in websearch is off for non-Kilo providers so this plugin is the only search path there
