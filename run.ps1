Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Starting GapFinder AI - Diagnostic Study Doctor Server" -ForegroundColor Green
Write-Host "Unified Full-Stack Server on http://localhost:8000" -ForegroundColor Yellow
Write-Host "Demo Login: student@demo.com / demo123" -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan

if (Get-Command python -ErrorAction SilentlyContinue) {
    python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    py -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
} elseif (Test-Path "$env:LOCALAPPDATA\Programs\Python\Python313\python.exe") {
    & "$env:LOCALAPPDATA\Programs\Python\Python313\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
} elseif (Test-Path "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe") {
    & "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
} else {
    Write-Error "Python executable not found in PATH or standard AppData directories. Please ensure Python is installed."
}
