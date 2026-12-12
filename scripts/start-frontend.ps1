$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $Root "frontend")

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw "Node.js/npm not found. Install Node.js 20+ first."
}
if (-not (Test-Path "node_modules")) { npm install }
npm run dev
