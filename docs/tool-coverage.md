# Tool Coverage

## Generated API Coverage

`npm run generate:manifest` parses `node_modules\@jlceda\pro-api-types\index.d.ts` and writes `src\generated\api-manifest.ts`.

Current generated source:

- package: `@jlceda/pro-api-types`
- version: `0.2.30`
- classes: 93
- methods: 676

Covered groups:

- Document Tree
- Integrated Library
- PCB & Footprint
- Panel
- Schematic & Symbol
- System

Use:

```text
eda_manifest
eda_call
```

`eda_manifest` discovers class/method IDs and safety profiles. `eda_call` invokes methods by generated method ID, for example:

```json
{
  "method": "pcb_Document.save",
  "args": []
}
```

Callback/function APIs are listed but rejected by `eda_call`, because MCP JSON transport cannot pass functions.

## Curated Tools

Curated tools remain for normal workflows:

- PCB read/write: primitives, nets, layers, DRC, placement, routing primitives, pours/fills/regions.
- Schematic read/write: components, wires, net flags, net ports, netlist, DRC.
- Library: device search/get, LCSC lookup, library list.
- Manufacture: Gerber, BOM, pick-and-place, 3D, PDF, netlist, DSN, autoroute/autolayout import/export.

## Safety Profiles

- `read`: inspect, DRC, export, navigate.
- `edit`: create, modify, delete, import, save.
- `admin`: document tree, file, storage, panel, window, WebSocket, and other system-level actions.

Default installer profile is `read,edit`. Enable admin explicitly:

```powershell
.\scripts\install-codex.ps1 -Profiles "read,edit,admin"
.\scripts\install-claude.ps1 -Profiles "read,edit,admin"
```
