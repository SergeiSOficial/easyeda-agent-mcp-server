param(
	[string]$Profiles = "read,edit",
	[switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$NodeExe = (Get-Command node).Source
$EntryScript = Join-Path $RepoRoot "scripts\codex-mcp-entry.mjs"
$ConfigDir = Join-Path $env:USERPROFILE ".codex"
$ConfigPath = Join-Path $ConfigDir "config.toml"

function Quote-Toml([string]$Value) {
	return "'" + ($Value -replace "'", "''") + "'"
}

Push-Location $RepoRoot
try {
	if (-not $SkipBuild) {
		if (-not (Test-Path "node_modules")) {
			npm ci
		}
		npm run compile
	}
}
finally {
	Pop-Location
}

New-Item -ItemType Directory -Force -Path $ConfigDir | Out-Null
$content = ""
if (Test-Path $ConfigPath) {
	$content = Get-Content -LiteralPath $ConfigPath -Raw
}

$block = @"
[mcp_servers.easyeda]
command = $(Quote-Toml $NodeExe)
args = [$(Quote-Toml $EntryScript)]
cwd = $(Quote-Toml $RepoRoot)
enabled = true
required = false
startup_timeout_sec = 10
tool_timeout_sec = 120
env = { EDA_WS_HOST = "127.0.0.1", EDA_WS_PORT = "15168", EDA_AGENT_PROFILES = "$Profiles", PATH = "C:\\Program Files\\nodejs;C:\\Windows\\System32;C:\\Windows", SystemRoot = "C:\\Windows" }
"@

$content = [regex]::Replace($content, "(?ms)^\[mcp_servers\.easyeda\]\r?\n.*?(?=^\[|\z)", "")
$content = $content.TrimEnd() + "`r`n`r`n" + $block + "`r`n"
Set-Content -LiteralPath $ConfigPath -Value $content -Encoding UTF8

Write-Host "Codex EasyEDA MCP config installed:" -ForegroundColor Green
Write-Host "  $ConfigPath"
Write-Host "  profiles: $Profiles"
