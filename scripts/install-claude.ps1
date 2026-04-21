param(
	[string]$Profiles = "read,edit",
	[switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$NodeExe = (Get-Command node).Source
$EntryScript = Join-Path $RepoRoot "scripts\codex-mcp-entry.mjs"
$ProjectMcpPath = Join-Path $RepoRoot ".mcp.json"

Push-Location $RepoRoot
try {
	if (-not $SkipBuild) {
		if (-not (Test-Path "node_modules")) {
			npm ci
		}
		npm run compile
	}

	$config = @{
		command = $NodeExe
		args = @($EntryScript)
		env = @{
			EDA_WS_HOST = "127.0.0.1"
			EDA_WS_PORT = "15168"
			EDA_AGENT_PROFILES = $Profiles
		}
	}
	$configJson = $config | ConvertTo-Json -Depth 8 -Compress

	$claude = Get-Command claude -ErrorAction SilentlyContinue
	if ($claude) {
		& $claude.Source mcp add-json --scope user easyeda $configJson
		Write-Host "Claude EasyEDA MCP user config installed through claude CLI." -ForegroundColor Green
	}
	else {
		$projectConfig = @{
			mcpServers = @{
				easyeda = $config
			}
		}
		$projectConfig | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $ProjectMcpPath -Encoding UTF8
		Write-Host "Claude CLI not found; wrote project MCP config:" -ForegroundColor Yellow
		Write-Host "  $ProjectMcpPath"
	}

	Write-Host "profiles: $Profiles"
}
finally {
	Pop-Location
}
