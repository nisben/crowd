@echo off
title CROWDOS – AI Crowd Operating System
color 0A

echo.
echo  ██████╗██████╗  ██████╗ ██╗    ██╗██████╗  ██████╗ ███████╗
echo ██╔════╝██╔══██╗██╔═══██╗██║    ██║██╔══██╗██╔═══██╗██╔════╝
echo ██║     ██████╔╝██║   ██║██║ █╗ ██║██║  ██║██║   ██║███████╗
echo ██║     ██╔══██╗██║   ██║██║███╗██║██║  ██║██║   ██║╚════██║
echo ╚██████╗██║  ██║╚██████╔╝╚███╔███╔╝██████╔╝╚██████╔╝███████║
echo  ╚═════╝╚═╝  ╚═╝ ╚═════╝  ╚══╝╚══╝ ╚═════╝  ╚═════╝╚══════╝
echo.
echo   AI Crowd Operating System — Full Stack Launcher
echo   ─────────────────────────────────────────────────
echo.

:: ── Backend ─────────────────────────────────────────────────────────────────
echo [1/2] Starting FastAPI backend on http://localhost:8000 ...
start "CROWDOS Backend" cmd /k "cd /d %~dp0 && python -m uvicorn backend.main:app --reload --port 8000 --host 0.0.0.0"

:: Give backend 2 seconds to boot
timeout /t 2 /nobreak >nul

:: ── Frontend ─────────────────────────────────────────────────────────────────
echo [2/2] Starting Vite frontend on http://localhost:5173 ...
start "CROWDOS Frontend" cmd /k "cd /d %~dp0 && npm run dev"

echo.
echo   ─────────────────────────────────────────────────
echo   Backend  → http://localhost:8000
echo   Frontend → http://localhost:5173
echo   API Docs → http://localhost:8000/docs
echo   WebSocket→ ws://localhost:8000/ws
echo   ─────────────────────────────────────────────────
echo.
pause
