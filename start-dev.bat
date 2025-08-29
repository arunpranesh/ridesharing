@echo off
echo Starting RIDEHUB Development Environment...
echo.

echo Starting Backend Server...
start "RIDEHUB Backend" cmd /k "cd server && npm run dev"

timeout /t 3 /nobreak > nul

echo Starting Frontend Server...
start "RIDEHUB Frontend" cmd /k "cd client && npm start"

echo.
echo Both servers are starting...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
echo Press any key to exit...
pause > nul
