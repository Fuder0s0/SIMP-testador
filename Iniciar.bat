@echo off
cd /d "%~dp0"
set "NODE_EXEC="
where node >nul 2>nul && set "NODE_EXEC=node"
if not defined NODE_EXEC for /d %%D in ("%ProgramFiles%\WindowsApps\OpenAI.CodexPrimaryRuntime*") do if exist "%%~D\dependencies\node\bin\node.exe" set "NODE_EXEC=%%~D\dependencies\node\bin\node.exe"
if not defined NODE_EXEC (
  echo Node.js nao encontrado. Instale o Node.js conforme o README.md.
  pause
  exit /b 1
)
echo Iniciando SIMP Testador. Mantenha esta janela aberta.
"%NODE_EXEC%" server.js
echo O testador foi encerrado. Se houve erro, consulte a mensagem acima.
pause
