@echo off
setlocal EnableExtensions
cd /d "%~dp0" || exit /b 1
for %%N in (node.exe) do set "TRAMO_NODE=%%~$PATH:N"
if not defined TRAMO_NODE (
  set "TRAMO_NODE=%ProgramFiles%\nodejs\node.exe"
  set "PATH=%ProgramFiles%\nodejs;%SystemRoot%\System32;%SystemRoot%;%PATH%"
)
if not exist "%TRAMO_NODE%" goto falta_node
"%TRAMO_NODE%" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 goto falta_node
if not exist "node_modules\express\package.json" (
  call npm ci
  if errorlevel 1 goto fallo
)
if not exist "web\out\index.html" (
  call npm run build
  if errorlevel 1 goto fallo
)
"%TRAMO_NODE%" --env-file-if-exists=.env scripts/start.mjs --open
if errorlevel 1 goto fallo
exit /b 0
:falta_node
echo Tramo necesita Node.js 24 o superior. Instalalo y volve a abrir este archivo.
:fallo
pause
exit /b 1
