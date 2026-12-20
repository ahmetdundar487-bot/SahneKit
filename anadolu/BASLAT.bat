@echo off
setlocal
cd /d "%~dp0"
set "PYTHONUTF8=1"
where py >nul 2>&1
if errorlevel 1 goto fallback
py -3 -B SahneKit.py
goto end
:fallback
python -B SahneKit.py
:end
if errorlevel 1 pause
endlocal
