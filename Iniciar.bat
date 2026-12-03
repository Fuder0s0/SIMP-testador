@echo off
cd /d "%~dp0"
set "NODE_EXEC="
if exist "%~dp0runtime\node.exe" set "NODE_EXEC=%~dp0runtime\node.exe"
if not defined NODE_EXEC where node >nul 2>nul && if not defined NODE_EXEC set "NODE_EXEC=node"
if not defined NODE_EXEC for /d %%D in ("%ProgramFiles%\WindowsApps\OpenAI.CodexPrimaryRuntime*") do if exist "%%~D\dependencies\node\bin\node.exe" set "NODE_EXEC=%%~D\dependencies\node\bin\node.exe"
if not defined NODE_EXEC (
  echo Node.js nao encontrado. Instale o Node.js conforme o README.md.
  pause
  exit /b 1
)
echo Iniciando SIMP Testador. Mantenha esta janela aberta.
"%NODE_EXEC%" server.js
if not errorlevel 1 exit /b 0
echo O testador foi encerrado. Se houve erro, consulte a mensagem acima.
pause
