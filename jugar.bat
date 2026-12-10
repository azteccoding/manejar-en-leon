@echo off
cd /d "%~dp0"
rem Abre el juego. Funciona con doble clic en index.html; con Python se abre como pagina local.
where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:8090/index.html
  python -m http.server 8090
) else (
  start "" index.html
)
