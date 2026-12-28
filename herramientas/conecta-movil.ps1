# Conecta un movil Android por wifi. El codigo lo escribe la persona aqui, y no se guarda.
$adb = (Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\Google.PlatformTools*\platform-tools\adb.exe" | Select-Object -First 1).FullName
if (-not $adb) { Write-Host 'Faltan las herramientas de Android.'; exit 1 }
function Find-Servicio($tipo) { foreach ($l in (& $adb mdns services)) { if ($l -match "$tipo\S*\s+(\d+\.\d+\.\d+\.\d+:\d+)") { return $Matches[1] } } }
function Test-Movil { [bool]((& $adb devices) -match '\tdevice$') }
function Read-Direccion($texto) { do { $d = (Read-Host $texto).Trim() } until ($d -match '^\d+\.\d+\.\d+\.\d+:\d+$'); $d }
Clear-Host
Write-Host ''
Write-Host '  CONECTAR EL MÓVIL POR WIFI' -ForegroundColor Cyan
Write-Host ''
Write-Host '  En el móvil: Opciones de desarrollador > Depuración inalámbrica (toca el nombre)'
Write-Host '  > Vincular dispositivo con código de vinculación. Deja esa ventana abierta.'
Write-Host ''
Write-Host '  Buscando el móvil. Si no aparece, pulsa una tecla para escribir la dirección a mano.'
$dir = $null
while (-not $dir) { if ([Console]::KeyAvailable) { [void][Console]::ReadKey($true); $dir = Read-Direccion '  Dirección IP y puerto que salen junto al código' } else { $dir = Find-Servicio '_adb-tls-pairing'; if (-not $dir) { Start-Sleep -Milliseconds 800 } } }
Write-Host "  Móvil encontrado. Escribe el código de 6 cifras y pulsa Intro." -ForegroundColor Green
do { $cod = (Read-Host '  Código').Trim() } until ($cod -match '^\d{6}$')
$sale = & $adb pair $dir $cod; $cod = $null; Clear-Host
if (-not ($sale -match 'Successfully paired')) { Write-Host '  NO EMPAREJADO. El código no vale o ha caducado. Pide otro y vuelve a empezar.' -ForegroundColor Yellow; exit 1 }
Write-Host '  Emparejado. Conectando...' -ForegroundColor Green
for ($i = 0; $i -lt 15 -and -not (Test-Movil); $i++) { $c = Find-Servicio '_adb-tls-connect'; if ($c) { [void](& $adb connect $c) }; Start-Sleep 1 }
while (-not (Test-Movil)) { [void](& $adb connect (Read-Direccion '  Cierra la ventana del código y escribe la «Dirección IP y puerto» de la pantalla Depuración inalámbrica')); Start-Sleep 1 }
Write-Host '  MÓVIL CONECTADO. Ya puedes volver al chat.' -ForegroundColor Green
