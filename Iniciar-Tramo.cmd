@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Instala Node.js 24 para abrir Tramo. & pause & exit /b 1)
if not exist "node_modules\express\package.json" (
  call npm ci
  if errorlevel 1 goto fallo
)
if not exist "web\out\index.html" (
  call npm run build
  if errorlevel 1 goto fallo
)
node --env-file-if-exists=.env scripts/start.mjs --open
if errorlevel 1 goto fallo
exit /b 0
:fallo
pause
exit /b 1
