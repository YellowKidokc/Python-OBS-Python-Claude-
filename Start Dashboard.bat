@echo off
pushd "%~dp0dashboard"
python --version || goto fail
node --version || goto fail
if not exist node_modules\.bin\vite.cmd call npm ci --no-audit --no-fund
if errorlevel 1 goto fail
call npm run dev -- --host 127.0.0.1 --port 3000 --open /files
popd
exit /b
:fail
echo Check Python 3.10+ and Node 22.12+ on PATH, and network access for first install.
pause
popd
exit /b 1
