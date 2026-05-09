# Script de verificação e inicialização do sistema

Write-Host "====================================" -ForegroundColor Cyan
Write-Host "Sistema de Emprestimos - Verificacao" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# Verificar Node.js
Write-Host "Verificando Node.js..." -ForegroundColor Yellow
$nodeVersion = node --version 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Node.js instalado: $nodeVersion" -ForegroundColor Green
} else {
    Write-Host "✗ Node.js nao encontrado. Instale o Node.js 18+ primeiro." -ForegroundColor Red
    exit 1
}

# Verificar estrutura de diretórios
Write-Host ""
Write-Host "Verificando estrutura..." -ForegroundColor Yellow

$dirs = @("backend", "frontend", "backend\src", "frontend\src")
foreach ($dir in $dirs) {
    if (Test-Path $dir) {
        Write-Host "✓ $dir" -ForegroundColor Green
    } else {
        Write-Host "✗ $dir nao encontrado" -ForegroundColor Red
    }
}

# Verificar arquivos principais
Write-Host ""
Write-Host "Verificando arquivos principais..." -ForegroundColor Yellow

$files = @(
    "backend\package.json",
    "backend\src\server.ts",
    "backend\src\app.ts",
    "frontend\package.json",
    "frontend\src\main.tsx",
    "frontend\src\App.tsx"
)

foreach ($file in $files) {
    if (Test-Path $file) {
        Write-Host "✓ $file" -ForegroundColor Green
    } else {
        Write-Host "✗ $file nao encontrado" -ForegroundColor Red
    }
}

# Verificar .env
Write-Host ""
Write-Host "Verificando configuracao..." -ForegroundColor Yellow

if (Test-Path "backend\.env.example") {
    Write-Host "✓ backend\.env.example encontrado" -ForegroundColor Green
    
    if (Test-Path "backend\.env") {
        Write-Host "✓ backend\.env ja existe" -ForegroundColor Green
    } else {
        Write-Host "! backend\.env nao encontrado. Copie .env.example para .env" -ForegroundColor Yellow
    }
} else {
    Write-Host "✗ backend\.env.example nao encontrado" -ForegroundColor Red
}

if (Test-Path "frontend\.env.example") {
    Write-Host "✓ frontend\.env.example encontrado" -ForegroundColor Green
    
    if (Test-Path "frontend\.env") {
        Write-Host "✓ frontend\.env ja existe" -ForegroundColor Green
    } else {
        Write-Host "! frontend\.env nao encontrado. Copie .env.example para .env" -ForegroundColor Yellow
    }
} else {
    Write-Host "✗ frontend\.env.example nao encontrado" -ForegroundColor Red
}

# Verificar node_modules
Write-Host ""
Write-Host "Verificando dependencias..." -ForegroundColor Yellow

$hasRootModules = Test-Path "node_modules"
$hasBackendModules = Test-Path "backend\node_modules"
$hasFrontendModules = Test-Path "frontend\node_modules"

if ($hasBackendModules) {
    Write-Host "✓ Backend dependencias instaladas" -ForegroundColor Green
} else {
    Write-Host "! Backend dependencias nao instaladas. Execute: cd backend && npm install" -ForegroundColor Yellow
}

if ($hasFrontendModules) {
    Write-Host "✓ Frontend dependencias instaladas" -ForegroundColor Green
} else {
    Write-Host "! Frontend dependencias nao instaladas. Execute: cd frontend && npm install" -ForegroundColor Yellow
}

# Resumo
Write-Host ""
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "Resumo" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan

if ($hasBackendModules -and $hasFrontendModules) {
    Write-Host ""
    Write-Host "Sistema pronto para executar!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Para iniciar o sistema:" -ForegroundColor White
    Write-Host "  npm run dev" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Ou separadamente:" -ForegroundColor White
    Write-Host "  Terminal 1: cd backend && npm run dev" -ForegroundColor Yellow
    Write-Host "  Terminal 2: cd frontend && npm run dev" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Acesse: http://localhost:5173" -ForegroundColor Cyan
} else {
    Write-Host ""
    Write-Host "Instale as dependencias primeiro:" -ForegroundColor Yellow
    Write-Host "  cd backend && npm install" -ForegroundColor White
    Write-Host "  cd ..\frontend && npm install" -ForegroundColor White
    Write-Host "  cd .." -ForegroundColor White
}

Write-Host ""
