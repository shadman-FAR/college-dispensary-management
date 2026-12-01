@echo off
title Dispensary - Setup
cd /d "%~dp0"
echo ==============================================
echo  College Dispensary - one-time setup
echo ==============================================

where node >nul 2>&1
if errorlevel 1 (
  echo.
  echo Node.js is not installed. Install it from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

echo.
echo [1/3] Installing libraries (npm install)...
call npm install
if errorlevel 1 (
  echo npm install failed. Check your internet connection and try again.
  pause
  exit /b 1
)

echo.
echo [2/3] Checking the .env settings file...
if exist ".env" (
  echo .env already exists, keeping it.
) else (
  copy ".env.example" ".env" >nul
  powershell -NoProfile -Command "$b=New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $s=($b | ForEach-Object { $_.ToString('x2') }) -join ''; (Get-Content .env) -replace '^JWT_SECRET=.*',('JWT_SECRET='+$s) | Set-Content .env -Encoding ascii"
  echo .env created with a new random secret.
)

echo.
echo [3/3] Sample data
set /p ANS=Load sample data now? This DELETES existing data in the database. (y/n): 
if /i "%ANS%"=="y" (
  call npm run seed
) else (
  echo Skipped sample data.
)

echo.
echo Setup finished. Now double-click start.bat
pause
