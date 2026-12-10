@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

if not exist "logs" mkdir "logs"
set "LOGFILE=%~dp0logs\startup.log"

echo ================================================================
echo   OIRMS - Online Interview ^& Recruitment Management System
echo ================================================================
echo [%date% %time%] Starting OIRMS launcher... >> "%LOGFILE%"

echo [Step 1/7] Checking Node.js installation...

:: Check PATH and common install / portable runtime locations
set "NODE_BIN="
where node >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    set "NODE_BIN=node"
) else if exist "%~dp0.runtime\node\node.exe" (
    set "PATH=%~dp0.runtime\node;%PATH%"
    set "NODE_BIN=%~dp0.runtime\node\node.exe"
) else if exist "%ProgramFiles%\nodejs\node.exe" (
    set "PATH=%ProgramFiles%\nodejs;%PATH%"
    set "NODE_BIN=%ProgramFiles%\nodejs\node.exe"
) else if exist "%LocalAppData%\Programs\nodejs\node.exe" (
    set "PATH=%LocalAppData%\Programs\nodejs;%PATH%"
    set "NODE_BIN=%LocalAppData%\Programs\nodejs\node.exe"
)

if "%NODE_BIN%"=="" (
    echo   Node.js was not found on this PC. Attempting automatic setup...
    echo [%date% %time%] Node.js not found. Testing internet connectivity... >> "%LOGFILE%"

    powershell -NoProfile -Command "try { $null = Invoke-WebRequest -Uri 'https://nodejs.org' -UseBasicParsing -TimeoutSec 8; exit 0 } catch { exit 1 }" >nul 2>&1
    if !ERRORLEVEL! NEQ 0 (
        echo.
        echo ================================================================
        echo   PROBLEM: Node.js Missing and No Internet Connection
        echo ================================================================
        echo   Node.js is required to run OIRMS, and your PC appears offline.
        echo   WHAT TO DO: Connect to the internet and double-click start.bat
        echo   again, OR install Node.js 20 LTS manually from https://nodejs.org
        echo ================================================================
        echo [%date% %time%] ERROR: No internet to download Node.js >> "%LOGFILE%"
        pause
        exit /b 1
    )

    :: Try winget first, then fallback to portable Node.js LTS zip (no admin required)
    where winget >nul 2>&1
    if !ERRORLEVEL! EQU 0 (
        echo   Installing Node.js LTS via Windows Package Manager...
        winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements --silent >> "%LOGFILE%" 2>&1
        if exist "%ProgramFiles%\nodejs\node.exe" (
            set "PATH=%ProgramFiles%\nodejs;%PATH%"
            set "NODE_BIN=%ProgramFiles%\nodejs\node.exe"
        )
    )

    if "%NODE_BIN%"=="" (
        echo   Downloading portable Node.js v20 LTS into .runtime\node (no admin needed)...
        if not exist ".runtime" mkdir ".runtime"
        powershell -NoProfile -Command "try { Invoke-WebRequest -Uri 'https://nodejs.org/dist/v20.18.1/node-v20.18.1-win-x64.zip' -OutFile '.runtime\node.zip' -UseBasicParsing; Expand-Archive -Path '.runtime\node.zip' -DestinationPath '.runtime' -Force; Move-Item '.runtime\node-v20.18.1-win-x64' '.runtime\node' -Force; Remove-Item '.runtime\node.zip' -Force; exit 0 } catch { Write-Error $_; exit 1 }" >> "%LOGFILE%" 2>&1
        if exist "%~dp0.runtime\node\node.exe" (
            set "PATH=%~dp0.runtime\node;%PATH%"
            set "NODE_BIN=%~dp0.runtime\node\node.exe"
        ) else (
            echo.
            echo ================================================================
            echo   PROBLEM: Could Not Install Node.js Automatically
            echo ================================================================
            echo   Automatic download failed. Please install Node.js 20 LTS from
            echo   https://nodejs.org and then double-click start.bat again.
            echo ================================================================
            pause
            exit /b 1
        )
    )
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VER=%%i
echo   -^> Node.js %NODE_VER% ready.

node "%~dp0scripts\bootstrap.js"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Launch stopped due to an error. Review logs\startup.log for details.
    pause
    exit /b 1
)

echo.
echo Press any key to close this launcher window (OIRMS continues running in background).
pause >nul
