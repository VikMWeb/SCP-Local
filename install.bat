@echo off
cd /d "%~dp0"
echo ==============================
echo SCP Local Test - install
echo ==============================
node -v
npm -v
npm install
pause
