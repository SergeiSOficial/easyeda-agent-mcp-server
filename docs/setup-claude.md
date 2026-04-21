# Claude Code Setup

Run:

```powershell
.\scripts\install-claude.ps1
```

Script behavior:

- Installs dependencies if missing.
- Builds the MCP server and EasyEDA extension bundle.
- If `claude` CLI exists, runs `claude mcp add-json --scope user easyeda ...`.
- If `claude` CLI is unavailable, writes project `.mcp.json` with the same MCP server config.
- Enables default profiles: `read,edit`.

Admin mode:

```powershell
.\scripts\install-claude.ps1 -Profiles "read,edit,admin"
```

Claude should see tools after restart or new session. First check:

```text
eda_status
eda_ping
eda_manifest
```
