#!/bin/sh
# Raspberry Pi / Linux: abre el juego en Chromium a pantalla completa
cd "$(dirname "$0")"
python3 -m http.server 8090 >/dev/null 2>&1 &
sleep 1
chromium-browser --start-fullscreen --enable-gpu-rasterization --ignore-gpu-blocklist http://localhost:8090/index.html 2>/dev/null || chromium --start-fullscreen http://localhost:8090/index.html
