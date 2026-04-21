# EasyEDA Pro Extension

The extension is the native side of the bridge. It runs inside EasyEDA Pro and uses the official extension API.

## Install Once

1. Build package:

```powershell
npm run build
```

2. In EasyEDA Pro, install:

```text
release\easyeda-agent-mcp-server_v1.0.0.eext
```

3. Enable external interactions for the extension.

EasyEDA Pro WebSocket API requires external interaction permission. Without it, `sys_WebSocket.register`, `send`, and `close` throw.

## Runtime

- Extension auto-starts on load.
- WebSocket URL: `ws://127.0.0.1:15168`.
- Normal connection stays quiet.
- `Agents -> Status` shows current extension state and last error.
- `Agents -> Reconnect Agent` restarts the extension-side bridge if needed.

## MCP Server Must Be Running

Codex or Claude starts the MCP server. Extension reconnects in the background until server appears.
