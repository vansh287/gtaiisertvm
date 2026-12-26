@echo off
title MARUTHAMALA
cd /d "%~dp0"
python tools\serve.py 8421 --open
pause
