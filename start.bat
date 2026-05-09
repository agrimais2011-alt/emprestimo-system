@echo off
title Sistema de Emprestimos - CRED
echo ============================================
echo    SISTEMA DE EMPRESTIMOS PESSOAIS - CRED
echo ============================================
echo.

:: Check admin rights
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Solicitando permissao de administrador...
    powershell -Command "Start-Process cmd -ArgumentList '/c \"%~f0\"' -Verb RunAs"
    exit /b
)

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [!] Node.js nao encontrado. Baixando e instalando...
    echo.
    powershell -Command "Invoke-WebRequest -Uri 'https://nodejs.org/dist/v22.15.0/node-v22.15.0-x64.msi' -OutFile '%TEMP%\node-install.msi'"
    echo [!] Instalando Node.js...
    msiexec /i "%TEMP%\node-install.msi" /passive /norestart
    set "PATH=%PATH%;C:\Program Files\nodejs"
    echo.
    echo [OK] Node.js instalado!
    echo.
)

set "PATH=%PATH%;C:\Program Files\nodejs"
set "PROJECT=C:\Users\ADM\Projects\emprestimo-system"

echo [1/3] Instalando dependencias do backend...
cd /d "%PROJECT%\backend"
call npm install

echo.
echo [2/3] Instalando dependencias do frontend...
cd /d "%PROJECT%\frontend"
call npm install

echo.
echo [3/3] Iniciando o sistema...
echo.
echo    Frontend: http://localhost:5173
echo    Backend:  http://localhost:3000
echo.

cd /d "%PROJECT%"
start "" cmd /c "set PATH=%PATH%;C:\Program Files\nodejs && cd /d %PROJECT%\backend && npm run dev"
timeout /t 3 /nobreak >nul
start "" cmd /c "set PATH=%PATH%;C:\Program Files\nodejs && cd /d %PROJECT%\frontend && npm run dev"
timeout /t 6 /nobreak >nul
start http://localhost:5173

echo.
echo [OK] Sistema rodando! Abrindo no navegador...
echo.
echo Pressione qualquer tecla para PARAR o sistema.
pause >nul
taskkill /f /im node.exe >nul 2>&1
