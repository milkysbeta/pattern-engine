@echo off
rem MONO Pattern Engine — starts the local server and opens the browser
cd /d "%~dp0"

rem start the server only if nothing is already listening on 8123
netstat -ano | findstr /r /c:"LISTENING.*:8123 " >nul 2>&1
if errorlevel 1 (
  start "MONO server" /min node server.js
  timeout /t 2 >nul
)

rem prefer Brave, fall back to the default browser
set "BRAVE=%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe"
if not exist "%BRAVE%" set "BRAVE=%ProgramFiles(x86)%\BraveSoftware\Brave-Browser\Application\brave.exe"
if not exist "%BRAVE%" set "BRAVE=%LOCALAPPDATA%\BraveSoftware\Brave-Browser\Application\brave.exe"

if exist "%BRAVE%" (
  start "" "%BRAVE%" --new-window http://localhost:8123
) else (
  start "" http://localhost:8123
)
