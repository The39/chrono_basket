@echo off
setlocal
cd /d "%~dp0"
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
if not exist "dist\index.html" (
  echo Version web manquante. Consulte le README pour construire l'application.
  pause
  exit /b 1
)
echo Basket Chrono
echo 1. Sur cet ordinateur uniquement
echo 2. Sur le reseau local pour tester avec ton telephone
echo    Choisis cette option uniquement sur un reseau prive de confiance.
choice /c 12 /n /m "Ton choix (1 ou 2) : "
if errorlevel 3 exit /b 1
if errorlevel 2 (
  echo Ouvre l'adresse Network dans Chrome sur ton telephone.
  call npm.cmd run preview -- --host 0.0.0.0 --port 4180 --strictPort
) else (
  call npm.cmd run preview -- --host 127.0.0.1 --port 4180 --strictPort --open
)
if errorlevel 1 (
  pause
  exit /b 1
)
