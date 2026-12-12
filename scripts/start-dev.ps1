$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $Root "backend"
$Frontend = Join-Path $Root "frontend"

if (-not (Get-Command py -ErrorAction SilentlyContinue)) {
  throw "Python launcher 'py' not found. Install Python 3.11+ first."
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw "Node.js/npm not found. Install Node.js 20+ first."
}

$BackendCommand = @"
Set-Location '$Backend'
if (!(Test-Path '.venv')) { py -3.11 -m venv .venv }
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8765 --reload
"@
$FrontendCommand = @"
Set-Location '$Frontend'
if (!(Test-Path 'node_modules')) { npm install }
npm run dev
"@

Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $BackendCommand)
Start-Sleep -Seconds 2
Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $FrontendCommand)
Write-Host "AP Guru AI local services are starting." -ForegroundColor Green
Write-Host "Backend: http://127.0.0.1:8765/docs"
Write-Host "Frontend: http://127.0.0.1:1420"
