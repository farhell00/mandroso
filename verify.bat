@echo off
REM Script de verification de l'installation POS Pro (Windows)

setlocal enabledelayedexpansion

echo.
echo 🔍 VERIFICATION DE L'INSTALLATION POS PRO
echo ==========================================
echo.

set CHECKS_PASSED=0
set CHECKS_FAILED=0

REM Fonction pour afficher le statut
echo Verification du systeme...
echo.

REM 1. Verifier Node.js
node --version >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo ✅ Node.js installe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ Node.js n'est pas installe
    set /a CHECKS_FAILED+=1
)

REM 2. Verifier npm
npm --version >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo ✅ npm installe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ npm n'est pas installe
    set /a CHECKS_FAILED+=1
)

echo.
echo Verification des fichiers...
echo.

REM 3. Verifier les fichiers
if exist "package.json" (
    echo ✅ package.json existe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ package.json n'existe pas
    set /a CHECKS_FAILED+=1
)

if exist ".env.example" (
    echo ✅ .env.example existe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ .env.example n'existe pas
    set /a CHECKS_FAILED+=1
)

if exist "config.js" (
    echo ✅ config.js existe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ config.js n'existe pas
    set /a CHECKS_FAILED+=1
)

if exist "server.js" (
    echo ✅ server.js existe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ server.js n'existe pas
    set /a CHECKS_FAILED+=1
)

if exist "app.js" (
    echo ✅ app.js existe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ app.js n'existe pas
    set /a CHECKS_FAILED+=1
)

if exist "index.html" (
    echo ✅ index.html existe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ index.html n'existe pas
    set /a CHECKS_FAILED+=1
)

if exist "styles.css" (
    echo ✅ styles.css existe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ styles.css n'existe pas
    set /a CHECKS_FAILED+=1
)

echo.
echo Verification des dependances...
echo.

REM 4. Verifier node_modules
if exist "node_modules" (
    echo ✅ node_modules existe
    set /a CHECKS_PASSED+=1
    
    if exist "node_modules\express" (
        echo ✅ Express installe
        set /a CHECKS_PASSED+=1
    ) else (
        echo ❌ Express n'est pas installe
        set /a CHECKS_FAILED+=1
    )
    
    if exist "node_modules\dotenv" (
        echo ✅ dotenv installe
        set /a CHECKS_PASSED+=1
    ) else (
        echo ❌ dotenv n'est pas installe
        set /a CHECKS_FAILED+=1
    )
) else (
    echo ⚠️  node_modules n'existe pas
    echo    Executer: npm install
    set /a CHECKS_FAILED+=1
)

echo.
echo Verification de la documentation...
echo.

REM 5. Verifier documentation
if exist "QUICK_START.md" (
    echo ✅ QUICK_START.md existe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ QUICK_START.md n'existe pas
    set /a CHECKS_FAILED+=1
)

if exist "DEPLOYMENT_GUIDE.md" (
    echo ✅ DEPLOYMENT_GUIDE.md existe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ DEPLOYMENT_GUIDE.md n'existe pas
    set /a CHECKS_FAILED+=1
)

if exist "TROUBLESHOOTING.md" (
    echo ✅ TROUBLESHOOTING.md existe
    set /a CHECKS_PASSED+=1
) else (
    echo ❌ TROUBLESHOOTING.md n'existe pas
    set /a CHECKS_FAILED+=1
)

echo.
echo ==========================================
echo.
echo 📊 RESUME
echo ✅ Reussi: !CHECKS_PASSED!
echo ❌ Echoue: !CHECKS_FAILED!
echo.

if !CHECKS_FAILED! equ 0 (
    echo 🎉 TOUT EST OK!
    echo.
    echo Prochaines etapes:
    echo 1. npm install (si node_modules n'existe pas^)
    echo 2. npm start
    echo 3. Ouvrir http://localhost:3000
    echo.
    pause
    exit /b 0
) else (
    echo ⚠️  ATTENTION!
    echo.
    echo Problemes detectes. Verifier ci-dessus.
    echo.
    pause
    exit /b 1
)
