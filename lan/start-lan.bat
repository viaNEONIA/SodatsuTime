@echo off
cd /d "%~dp0"
echo Trusted private Wi-Fi only. Do not expose this server to the internet.
where py >nul 2>nul
if not errorlevel 1 (
  py -3 lan_server.py --listen 0.0.0.0 --port 8765
) else (
  python lan_server.py --listen 0.0.0.0 --port 8765
)
pause
