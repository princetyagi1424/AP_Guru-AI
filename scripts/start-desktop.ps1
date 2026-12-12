$ErrorActionPreference = "Stop"
$BackendScript = Join-Path $PSScriptRoot "start-backend.ps1"
$DesktopScript = Join-Path $PSScriptRoot "start-tauri.ps1"

Start-Process -FilePath "powershell.exe" -ArgumentList @(
  "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$BackendScript`""
)
Start-Sleep -Seconds 2
Start-Process -FilePath "powershell.exe" -ArgumentList @(
  "-NoExit", "-ExecutionPolicy", "Bypass", "-File", "`"$DesktopScript`""
)
Write-Host "AP Guru AI desktop and local backend are starting." -ForegroundColor Green
