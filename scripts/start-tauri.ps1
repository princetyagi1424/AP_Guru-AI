$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $Root "frontend")

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw "Node.js/npm not found. Install Node.js 20+ first."
}
if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
  throw "Rust/Cargo not found. Install Rust from https://rustup.rs/ and the Visual Studio C++ Build Tools."
}
if (-not (Test-Path "node_modules")) { npm install }
npm run tauri:dev
