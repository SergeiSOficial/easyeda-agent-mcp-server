# EasyEDA Agent MCP Server

Claude Code and Codex bridge for EasyEDA Pro.

## What It Does

- Runs a local MCP stdio server for Claude Code and Codex.
- Runs an EasyEDA Pro extension that auto-connects to the local MCP server over `ws://127.0.0.1:15168`.
- Exposes curated PCB/schematic/library tools for normal agent work.
- Exposes `eda_manifest` and `eda_call` for full documented EasyEDA Pro API access generated from `@jlceda/pro-api-types@0.2.30`.
- Uses safety profiles: `read`, `edit`, `admin`. Default install enables `read,edit`.

## Quick Start

```powershell
npm ci
npm run build
.\scripts\install-codex.ps1
.\scripts\install-claude.ps1
```

Install `release\easyeda-agent-mcp-server_v1.0.0.eext` in EasyEDA Pro once and enable external interactions for the extension. After that, the extension reconnects automatically.

## Key Tools

- `eda_status`: MCP bridge and EasyEDA extension health.
- `eda_ping`: round-trip bridge test.
- `eda_manifest`: generated EasyEDA Pro API inventory.
- `eda_call`: expert call into any documented API method using method IDs from `eda_manifest`.
- `pcb_run_drc`, `sch_run_drc`: design-rule checks.
- `pcb_get_all_primitives`, `sch_get_all_components`, `lib_search_device`: common inspection workflows.

## Official Sources

Implementation follows:

- <https://prodocs.easyeda.com/en/api/guide/>
- <https://prodocs.easyeda.com/en/api/reference/pro-api.html>
- <https://prodocs.easyeda.com/en/api/reference/pro-api.sys_websocket.html>
- <https://prodocs.easyeda.com/en/api/guide/extension-json.html>
- <https://prodocs.easyeda.com/en/api/guide/invoke-apis.html>
- <https://prodocs.easyeda.com/en/api/guide/ancillary-projects/pro-api-types.html>

## Development

```powershell
npm run generate:manifest
npm run typecheck
npm test
npm run compile
npm run package:eext
```

Dev server:

```powershell
.\scripts\dev.ps1
```
