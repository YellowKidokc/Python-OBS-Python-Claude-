@echo off
pushd "%~dp0"
python -B desktop.py
if errorlevel 1 echo Install Python 3.10 or newer with Python on PATH.
pause
popd
