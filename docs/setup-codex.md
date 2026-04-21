# Codex Setup

Run:

```powershell
.\scripts\install-codex.ps1
```

Script does this:

- Installs dependencies if missing.
- Builds `dist\mcp-server\index.js` and `dist\index.js`.
- Updates `%USERPROFILE%\.codex\config.toml`.
- Replaces any stale `[mcp_servers.easyeda]` block.
- Enables default profiles: `read,edit`.

Generated Codex MCP entry points to:

```text
scripts\codex-mcp-entry.mjs
```

That entry starts the built MCP server. If build output is missing, it prints a clear error instead of silently failing.

Admin mode:

```powershell
.\scripts\install-codex.ps1 -Profiles "read,edit,admin"
```

Use admin only when agents should manage document tree, files, windows, panels, storage, or system-level APIs.
