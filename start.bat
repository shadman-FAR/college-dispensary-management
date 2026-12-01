@echo off
title Dispensary - Server (keep this window open)
cd /d "%~dp0"

if not exist ".env" (
  echo .env file not found. Double-click setup.bat first.
  pause
  exit /b 1
)

echo Checking MongoDB service...
sc query MongoDB | find "RUNNING" >nul
if errorlevel 1 (
  echo MongoDB is not running. Trying to start it...
  net start MongoDB >nul 2>&1
  sc query MongoDB | find "RUNNING" >nul
  if errorlevel 1 (
    echo.
    echo Could not start MongoDB. Right-click start.bat and choose "Run as administrator".
    pause
    exit /b 1
  )
)
echo MongoDB is running.

echo Starting the website at http://localhost:3000 ...
start "" cmd /c "timeout /t 5 /nobreak >nul & start http://localhost:3000"
call npm run dev
pause
