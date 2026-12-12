$ErrorActionPreference = "Stop"
$BackendScript = Join-Path $PSScriptRoot "start-backend.ps1"
$FrontendScript = Join-Path $PSScriptRoot "start-frontend.ps1"

Start-Process -FilePath "powershell.exe" -ArgumentList @(
  "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$BackendScript`""
)
Start-Sleep -Seconds 2
Start-Process -FilePath "powershell.exe" -ArgumentList @(
  "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$FrontendScript`""
)

Write-Host "AP Guru AI services are starting." -ForegroundColor Green
Write-Host "Backend docs: http://127.0.0.1:8765/docs"
Write-Host "Frontend: http://127.0.0.1:1420"
