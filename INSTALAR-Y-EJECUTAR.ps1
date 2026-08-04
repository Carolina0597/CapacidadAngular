$ErrorActionPreference = "Stop"

Write-Host "Validando Node.js..." -ForegroundColor Cyan
$nodeVersion = node -v
Write-Host "Node detectado: $nodeVersion"

Write-Host "Instalando dependencias con npm. Se mostrara avance detallado..." -ForegroundColor Cyan
npm install --loglevel=info
if ($LASTEXITCODE -ne 0) { throw "npm install fallo. Revisa el error de red, proxy o certificado mostrado arriba." }

Write-Host "Compilando Angular..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { throw "La compilacion fallo." }

Write-Host "Iniciando la aplicacion en http://localhost:4200 ..." -ForegroundColor Green
npm start
