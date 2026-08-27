# Descargar Three.js (min) y OrbitControls desde unpkg a src/vendor
$base = Join-Path -Path $PSScriptRoot -ChildPath "..\src\vendor\three"
$threeUrl = 'https://unpkg.com/three@0.152.2/build/three.min.js'
$controlsUrl = 'https://unpkg.com/three@0.152.2/examples/js/controls/OrbitControls.js'

# Crear directorios
$threeBuildDir = Join-Path $base 'build'
$threeExamplesDir = Join-Path $base 'examples\js\controls'
New-Item -ItemType Directory -Force -Path $threeBuildDir | Out-Null
New-Item -ItemType Directory -Force -Path $threeExamplesDir | Out-Null

Write-Host "Descargando Three.js..."
$threeDest = Join-Path $threeBuildDir 'three.min.js'
Invoke-WebRequest -Uri $threeUrl -OutFile $threeDest -UseBasicParsing
Write-Host "Three guardado en: $threeDest"

Write-Host "Descargando OrbitControls..."
$controlsDest = Join-Path $threeExamplesDir 'OrbitControls.js'
Invoke-WebRequest -Uri $controlsUrl -OutFile $controlsDest -UseBasicParsing
Write-Host "OrbitControls guardado en: $controlsDest"

Write-Host "Listo. Ahora abre index.html en el navegador (file://) o usa Live Server si lo prefieres."