@echo off
title UltraX Pro Keygen & License Server
color 0b
echo =========================================================
echo    UltraX Pro - Standalone License Server & Keygen
echo =========================================================
echo.
cd /d "%~dp0\keygen-server"
if not exist server.js (
    echo [ERROR] server.js not found in keygen-server directory.
    pause
    exit /b 1
)

echo Starting Server on http://localhost:3000 ...
echo Close this window to stop the server.
echo.
node server.js
pause
