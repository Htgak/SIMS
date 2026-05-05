@echo off
echo Starting Smart Inventory AI System...
echo.

REM Start Backend (FastAPI)
echo [1/2] Starting Backend Server...
start "Backend - FastAPI" cmd /k "cd /d %~dp0 && .\venv\Scripts\activate && uvicorn backend.app.main:app --reload"

REM Wait 3 seconds
timeout /t 3 /nobreak >nul

REM Start Frontend (React + Vite)
echo [2/2] Starting Frontend Dashboard...
start "Frontend - React" cmd /k "cd /d %~dp0\frontend && npm run dev"

echo.
echo ========================================
echo   2 services started (Backend + Frontend)
echo ========================================
echo.
echo Backend:   http://localhost:8000
echo Frontend:  http://localhost:5173
echo API Docs:  http://localhost:8000/docs
echo.
echo NOTE: CV Engine NOT started - camera accessed directly by backend
echo.
echo Press any key to close this launcher...
pause >nul
