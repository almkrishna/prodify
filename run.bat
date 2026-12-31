@echo off
rem Starts Prodify. Double-click it, or run it from a terminal with options such as --demo.
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is needed. Install it from https://nodejs.org and run this again.
  pause
  exit /b 1
)
node scripts\run.mjs %*
if errorlevel 1 pause
