@echo off
echo ========================================================
echo Starting GapFinder AI - Diagnostic Study Doctor Server
echo Unified Full-Stack Server on http://localhost:8000
echo Demo Login: student@demo.com / demo123
echo ========================================================

:: Check if python is in PATH
where python >nul 2>&1
if %errorlevel% equ 0 (
    python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
    goto end
)

:: Check common Windows Python installation paths
if exist "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" (
    "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
    goto end
)
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" (
    "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
    goto end
)
if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" (
    "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
    goto end
)

:: Fallback using py launcher
py -m uvicorn backend.main:app --host 127.0.0.1 --port 8000

:end
pause
