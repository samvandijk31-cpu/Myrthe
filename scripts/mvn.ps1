[CmdletBinding(PositionalBinding = $false)]
param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]] $Args
)

$ErrorActionPreference = "Stop"

function Get-MavenCmd {
  $cmd = Get-Command mvn -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Path }

  $version = "3.9.9"
  $root = Join-Path $PSScriptRoot ".."
  $toolsDir = Join-Path $root ".tools"
  $mavenDir = Join-Path $toolsDir ("apache-maven-" + $version)
  $mvnPath = Join-Path $mavenDir "bin\mvn.cmd"

  if (Test-Path $mvnPath) { return $mvnPath }

  New-Item -ItemType Directory -Force -Path $toolsDir | Out-Null

  $zipPath = Join-Path $toolsDir ("apache-maven-" + $version + "-bin.zip")
  $primary = "https://dlcdn.apache.org/maven/maven-3/$version/binaries/apache-maven-$version-bin.zip"
  $archive = "https://archive.apache.org/dist/maven/maven-3/$version/binaries/apache-maven-$version-bin.zip"

  Write-Host "Maven not found. Downloading Apache Maven $version..." -ForegroundColor Cyan
  try {
    Invoke-WebRequest -Uri $primary -OutFile $zipPath
  } catch {
    Write-Host "Primary download failed, trying archive..." -ForegroundColor Yellow
    Invoke-WebRequest -Uri $archive -OutFile $zipPath
  }

  Write-Host "Extracting..." -ForegroundColor Cyan
  Expand-Archive -Force -Path $zipPath -DestinationPath $toolsDir
  Remove-Item -Force $zipPath

  if (!(Test-Path $mvnPath)) {
    throw "Maven download/extract failed; expected $mvnPath"
  }

  return $mvnPath
}

$mvn = Get-MavenCmd
Write-Host ("Using Maven: " + $mvn) -ForegroundColor DarkGray
& $mvn @Args


