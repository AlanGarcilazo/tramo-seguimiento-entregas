param([Parameter(Mandatory)][string]$Archive)

$ErrorActionPreference = 'Stop'
$scratch = Join-Path ([IO.Path]::GetTempPath()) ("Tramo prueba " + [guid]::NewGuid())
$bundle = Join-Path $scratch 'Distribucion'
Expand-Archive -LiteralPath $Archive -DestinationPath $bundle

# El intérprete de comandos pierde el PATH largo. La instalación simulada
# afecta solo al lanzador. Chromium y el proceso de pruebas usan su entorno normal.
$nodeExe = (Get-Command node.exe).Source
$programs = Join-Path $scratch 'Program Files'
$nodeDir = New-Item -ItemType Directory -Path (Join-Path $programs 'nodejs') -Force
Copy-Item -LiteralPath $nodeExe -Destination (Join-Path $nodeDir.FullName 'node.exe')

# Windows repone ProgramFiles al crear cmd.exe. Se establece dentro del mismo
# intérprete para que el lanzador encuentre exactamente la instalación simulada.
$start = [Diagnostics.ProcessStartInfo]::new($env:ComSpec, '/d /c set "ProgramFiles=%TRAMO_TEST_PROGRAM_FILES%" && call Iniciar-Tramo.cmd')
$start.WorkingDirectory = Join-Path $bundle 'Tramo'
$start.UseShellExecute = $false
$start.CreateNoWindow = $true
$start.RedirectStandardInput = $true
$start.Environment['Path'] = 'C:\ruta-de-prueba;' * 600
$start.Environment['TRAMO_TEST_PROGRAM_FILES'] = $programs
$start.Environment['PORT'] = '4320'
$start.Environment['DATABASE_URL'] = ''
$start.Environment['TRAMO_DATA_DIR'] = Join-Path $scratch 'datos'
$start.Environment['BROWSER'] = 'none'
$process = [Diagnostics.Process]::Start($start)
try {
  $process.StandardInput.Close()
  $deadline = [DateTime]::UtcNow.AddSeconds(60)
  do {
    if ($process.HasExited) { throw "El lanzador salió con código $($process.ExitCode)." }
    $health = $null
    try { $health = Invoke-RestMethod 'http://127.0.0.1:4320/api/health' -TimeoutSec 2 }
    catch { Start-Sleep -Milliseconds 400 }
  } until ($health -or [DateTime]::UtcNow -ge $deadline)
  if ($health.service -ne 'tramo' -or $health.database -ne 'PGlite') {
    throw 'El paquete no abrió su API con la base embebida en el puerto 4320.'
  }

  $env:TRAMO_TEST_RUNNING_PACKAGE = '1'
  & $nodeExe "$PSScriptRoot/../node_modules/@playwright/test/cli.js" test --reporter=line --global-timeout=180000
  if ($LASTEXITCODE -ne 0) { throw "Fallaron las pruebas del paquete (código $LASTEXITCODE)." }
}
finally {
  if (-not $process.HasExited) {
    $process.Kill($true)
    $process.WaitForExit()
  }
  $process.Dispose()
}
