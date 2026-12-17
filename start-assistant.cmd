@echo off
cd /d "%~dp0"
node tools/extension.mjs || (pause & exit /b 1)
echo OpenSkyDive: http://127.0.0.1:8787/   Practice: http://127.0.0.1:8787/practice
echo Load unpacked extension from dist\ListenWeb. Keep pairing code private. Ctrl+C to exit.
node gateway/server.mjs
pause
