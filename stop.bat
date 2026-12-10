@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

if not exist "logs" mkdir "logs"
set "LOGFILE=%~dp0logs\startup.log"
set "PIDFILE=%~dp0logs\server.pid"

echo ================================================================
echo   Stopping OIRMS Server...
echo ================================================================

set "STOPPED=0"

if exist "%PIDFILE%" (
    set /p SERVER_PID=<"%PIDFILE%"
    if not "!SERVER_PID!"=="" (
        taskkill /PID !SERVER_PID! /T /F >nul 2>&1
        if !ERRORLEVEL! EQU 0 (
            echo   -^> Stopped OIRMS server process ^(PID !SERVER_PID!^).
            echo [%date% %time%] Stopped PID !SERVER_PID! >> "%LOGFILE%"
            set "STOPPED=1"
        )
    )
    del /f /q "%PIDFILE%" >nul 2>&1
)

:: Also check PORT in .env (default 5000) in case PID file was missing
set "APP_PORT=5000"
if exist ".env" (
    for /f "usebackq tokens=1,2 delims==" %%a in (".env") do (
        if "%%a"=="PORT" set "APP_PORT=%%b"
    )
)

for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":%APP_PORT% " ^| findstr "LISTENING"') do (
    taskkill /PID %%p /T /F >nul 2>&1
    if !ERRORLEVEL! EQU 0 (
        echo   -^> Stopped listener on port %APP_PORT% ^(PID %%p^).
        set "STOPPED=1"
    )
)

if "!STOPPED!"=="0" (
    echo   -^> OIRMS does not appear to be running right now.
) else (
    echo   -^> OIRMS stopped cleanly.
)

pause
