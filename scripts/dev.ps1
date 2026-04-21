param(
	[string]$Profiles = "read,edit"
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

Push-Location $RepoRoot
try {
	if (-not (Test-Path "node_modules")) {
		npm ci
	}

	npm run compile

	$env:EDA_WS_HOST = "127.0.0.1"
	$env:EDA_WS_PORT = "15168"
	$env:EDA_AGENT_PROFILES = $Profiles

	Write-Host "EasyEDA Agent MCP dev server" -ForegroundColor Green
	Write-Host "  WebSocket: ws://$env:EDA_WS_HOST`:$env:EDA_WS_PORT"
	Write-Host "  Profiles: $Profiles"
	Write-Host "  Extension package after full build: release\easyeda-agent-mcp-server_v1.0.0.eext"
	Write-Host "  Start EasyEDA Pro with extension installed; it auto-connects."

	npm run start
}
finally {
	Pop-Location
}
