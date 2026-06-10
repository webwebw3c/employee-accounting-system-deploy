@echo off
setlocal

set "ROOT=%~dp0"
cd /d "%ROOT%"

echo ==========================================
echo HR Pro Ledger - project starter
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found.
  echo Install Node.js LTS: https://nodejs.org/
  echo Then close this window and run START_WINDOWS.bat again.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found. Reinstall Node.js LTS.
  pause
  exit /b 1
)

where python >nul 2>nul
if errorlevel 1 (
  where py >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] Python was not found.
    echo Install Python 3: https://www.python.org/downloads/
    echo During installation enable "Add Python to PATH".
    pause
    exit /b 1
  )
)

if not exist "backend\.env" (
  copy "backend\.env.example" "backend\.env" >nul
  echo Created backend\.env
)

if not exist "frontend\.env" (
  copy "frontend\.env.example" "frontend\.env" >nul
  echo Created frontend\.env
)

echo.
echo [1/4] Installing backend dependencies...
cd /d "%ROOT%backend"
if not exist "node_modules" (
  call npm install
  if errorlevel 1 (
    echo [ERROR] Failed to install backend dependencies.
    pause
    exit /b 1
  )
) else (
  echo Backend dependencies already exist.
)

echo.
echo [2/4] Checking database...
if not exist "C:\tmp\hr_pro_ledger_dev.db" (
  echo Database was not found. Creating a fresh database...
  call npm run db:init
  if errorlevel 1 (
    echo [ERROR] Failed to create database.
    pause
    exit /b 1
  )
) else (
  echo Database already exists: C:\tmp\hr_pro_ledger_dev.db
  echo Existing employees will be kept.
)

echo.
echo [3/4] Installing frontend dependencies...
cd /d "%ROOT%frontend"
if not exist "node_modules" (
  call npm install
  if errorlevel 1 (
    echo [ERROR] Failed to install frontend dependencies.
    pause
    exit /b 1
  )
) else (
  echo Frontend dependencies already exist.
)

echo.
echo [4/4] Starting servers...
start "HR Pro Ledger Backend" cmd /k "cd /d ""%ROOT%backend"" && npm run dev"
timeout /t 5 /nobreak >nul
start "HR Pro Ledger Frontend" cmd /k "cd /d ""%ROOT%frontend"" && npm run dev"
timeout /t 3 /nobreak >nul

start http://localhost:5173

echo.
echo Done.
echo Open in browser: http://localhost:5173
echo.
echo Login accounts:
echo   admin    / Password123!
echo   director / Password123!
echo.
echo To stop the project, close the two terminal windows:
echo   HR Pro Ledger Backend
echo   HR Pro Ledger Frontend
echo.
pause
