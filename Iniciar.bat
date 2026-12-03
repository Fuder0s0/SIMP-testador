@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Dependencias ainda nao instaladas. Consulte o README.md.
  pause
  exit /b 1
)
npm start
pause
