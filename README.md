# SmartSeek

Install Python 3.12 and Node.js 22 or 24 on Windows. Double-click **Start-SmartSeek.cmd**. On first launch paste your Gemini API key after `GEMINI_API_KEY=` in Notepad, save and close it. The launcher installs dependencies and opens http://127.0.0.1:3001. Keep both server windows open. Close them to stop.

Choose `smartseek/backend/sample_dashcam.mp4`, enter `taxi`, and click **Investigate**. This uploads the clip to Gemini 2.5 Flash and scores descriptions with Gemini Decision 2. Click a timestamp to seek. **Fix playback** creates a local WebM preview.
