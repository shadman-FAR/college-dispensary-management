@echo off
title Dispensary - Reset sample data
cd /d "%~dp0"
echo This DELETES all data in the dispensary database and loads fresh sample data.
set /p ANS=Continue? (y/n): 
if /i "%ANS%"=="y" call npm run seed
pause
