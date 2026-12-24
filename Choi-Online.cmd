@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Can Node.js 24 de chay may chu. Mo Ma-Dao.html neu chi choi offline.
  pause
  exit /b 1
)
node launch.js
if errorlevel 1 pause
