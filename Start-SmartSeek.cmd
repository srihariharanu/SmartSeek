@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  py -3 -m venv .venv || python -m venv .venv || goto fail
)
if not exist ".env" if not defined GEMINI_API_KEY (
  echo GEMINI_API_KEY=>.env
  echo Paste your Gemini API key after the equals sign, save and close Notepad.
  start /wait "" notepad.exe ".env"
)
fc /b smartseek\backend\requirements.txt .venv\smartseek-installed.txt >nul 2>&1
if not errorlevel 1 goto checkkey
".venv\Scripts\python.exe" -m pip install -r smartseek\backend\requirements.txt || goto fail
copy /y smartseek\backend\requirements.txt .venv\smartseek-installed.txt >nul
:checkkey
".venv\Scripts\python.exe" -c "from dotenv import load_dotenv; import os; load_dotenv('.env'); assert os.getenv('GEMINI_API_KEY') or os.getenv('GOOGLE_API_KEY'), 'Set GEMINI_API_KEY in .env'" || goto fail
:frontend
pushd smartseek\frontend || goto fail
if not exist node_modules\.bin\next.cmd (
  call npm ci || goto fail
)
popd
start "SmartSeek API" cmd /k .venv\Scripts\python.exe smartseek\backend\server.py
start "SmartSeek UI" cmd /k npm --prefix smartseek/frontend run dev -- --hostname 127.0.0.1 --port 3001
curl.exe -fsS --retry 15 --retry-connrefused --retry-delay 1 -o NUL http://127.0.0.1:3001/ || goto fail
start "" http://127.0.0.1:3001/
exit /b 0
:fail
echo Setup failed. Check Python, Node.js and the Gemini key in .env.
pause
exit /b 1
