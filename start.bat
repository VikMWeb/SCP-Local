@echo off
cd /d "%~dp0"
echo ==============================
echo SCP Local Test - start server
echo URL: http://127.0.0.1:5501/
echo Admin: http://127.0.0.1:5501/admin.html
echo ==============================
npm start
pause
