[CmdletBinding(PositionalBinding = $false)]
param(
  [string[]] $Args = @()
)

$ErrorActionPreference = "Stop"
$root = Join-Path $PSScriptRoot ".."
Push-Location $root

try {
  $base = @("-DskipTests", "package")
  & (Join-Path $PSScriptRoot "mvn.ps1") -Args ($base + $Args)
} finally {
  Pop-Location
}


