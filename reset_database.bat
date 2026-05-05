@echo off
echo.
echo ========================================
echo     DATABASE RESET UTILITY
echo ========================================
echo.
echo WARNING: This will delete all data!
echo.
pause

echo.
echo [1/3] Stopping any running backend processes...
taskkill /F /IM python.exe /FI "WINDOWTITLE eq Backend*" 2>nul
timeout /t 2 /nobreak >nul

echo [2/3] Deleting old database...
del /F /Q sql_app.db 2>nul
echo     Old database deleted

echo [3/3] Creating new database with updated schema...
call venv\Scripts\activate.bat
python -m backend.update_db
python -c "import sys; sys.path.insert(0, '.'); exec(open('backend/seed_data.py').read())"

echo.
echo ========================================
echo   DATABASE RESET COMPLETE!
echo ========================================
echo.
echo You can now start the backend server.
pause
