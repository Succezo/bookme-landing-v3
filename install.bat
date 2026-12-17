@echo off
chcp 65001 >nul
title BookMe Landing Platform - Installer
echo.
echo   ============================================
echo   BookMe Landing Page Platform - Installer
echo   ============================================
echo.

:: Check Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed.
    echo Please install Node.js 22+ from https://nodejs.org
    echo Then run this installer again.
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VER=%%i
echo [1/5] Node.js %NODE_VER% detected

:: Install backend dependencies
echo.
echo [2/5] Installing backend dependencies...
cd backend
call npm install --production
echo Backend ready

:: Install frontend dependencies
echo.
echo [3/5] Installing frontend dependencies..
cd ..\frontend
call npm install
echo Frontend ready

:: Build frontend
echo.
echo [4/5] Building frontend..
call npm run build
echo Frontend built

:: Generate config
echo.
echo [5/5] Generating configuration..
cd ..\backend
mkdir data\uploads data\backups logs 2>nul

node -e "console.log(require('crypto').randomBytes(48).toString('hex'))" > .jwt.tmp
set /p JWT_SECRET=<.jwt.tmp
del .jwt.tmp

node -e "console.log(require('crypto').randomBytes(12).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 10))" > .pass.tmp
set /p ADMIN_PASS=<.pass.tmp
del .pass.tmp

echo PORT=3001 > .env
echo NODE_ENV=production >> .env
echo JWT_SECRET=%JWT_SECRET% >> .env
echo BOOKME_DATA_DIR=./data >> .env
echo APP_NAME=My Business >> .env
echo APP_URL=http://localhost:3001 >> .env
echo ADMIN_EMAIL=admin@bookme.local >> .env
echo DEFAULT_TIMEZONE=UTC >> .env
echo DEFAULT_LANGUAGE=en >> .env
echo DEFAULT_CURRENCY=USD >> .env

echo.
echo   ============================================
echo   INSTALLATION COMPLETE!
echo   ============================================
echo.
echo   Admin Login:  admin@bookme.local
echo   Admin Pass:   %ADMIN_PASS%
echo   Server URL:   http://localhost:3001
echo.
echo   Save the password above! Change it after first login.
echo.
echo   To start:  cd backend ^& npm start
echo.
pause
