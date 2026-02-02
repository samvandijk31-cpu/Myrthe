[CmdletBinding(PositionalBinding = $false)]
param(
  [string[]] $Args = @()
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($env:GEMINI_API_KEY)) {
  Write-Host "Missing GEMINI_API_KEY. Set it like:" -ForegroundColor Yellow
  Write-Host '$env:GEMINI_API_KEY="YOUR_KEY_HERE"' -ForegroundColor Yellow
  exit 1
}

$root = Join-Path $PSScriptRoot ".."
Push-Location $root

try {
  $base = @("spring-boot:run")
  & (Join-Path $PSScriptRoot "mvn.ps1") -Args ($base + $Args)
} finally {
  Pop-Location
}


