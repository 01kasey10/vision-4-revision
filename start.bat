@echo off
rem Serves Vision 4 Revision locally and opens it in your browser.
cd /d "%~dp0"
start "" http://localhost:8000
echo Serving on http://localhost:8000  (close this window to stop)
python -m http.server 8000 --bind 127.0.0.1 || py -m http.server 8000 --bind 127.0.0.1
