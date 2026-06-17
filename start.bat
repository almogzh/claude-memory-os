@echo off
chcp 65001 >nul
title Claude Memory OS
cd /d "%~dp0"
echo.
echo   ==================================
echo     Claude Memory OS  -  starting...
echo   ==================================
echo.
rem Start the local server in its own minimized window.
start "Claude Memory OS server" /min cmd /c "node server.js"
rem Give the server ~2s to bind the port before opening the browser.
ping 127.0.0.1 -n 3 >nul
start "" http://localhost:4747
echo   Opened http://localhost:4747 in your browser.
echo   (The server runs in a minimized window. Close it to stop.)
echo.
exit
