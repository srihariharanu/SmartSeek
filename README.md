# SmartSeek

Search local dashcam footage with a natural-language query. Review the live investigation trace, seek to a finding, and inspect nearby frames. Gemini 2.5 Flash analyzes the video and Gemini Decision 2 scores the descriptions.

## Windows quick start

1. Install [Python 3.12](https://www.python.org/downloads/) with pip and [Node.js 22 or 24](https://nodejs.org/) with npm. Reopen your terminal after installing.
2. Download and extract the repository ZIP or clone it with Git.

   ```sh
   git clone https://github.com/srihariharanu/SmartSeek.git
   cd SmartSeek
   ```

3. Double-click **Start-SmartSeek.cmd** in the repository root. On first launch, paste your [Google AI Studio API key](https://aistudio.google.com/apikey) after `GEMINI_API_KEY=` in Notepad. Save and close the file. The key needs access to Flash, Files and Decision 2.
4. Allow the first dependency installation to finish. The launcher opens [SmartSeek](http://127.0.0.1:3001). Keep the API and UI windows open. Press Ctrl+C in each to stop. Run the same script to restart.

## Try a search

Select `smartseek/backend/sample_dashcam.mp4`, enter `taxi`, and click **Investigate**. This sends the video and query to Google for analysis. Use MP4 files up to 500 MB. Internet access and available Gemini quota are required. Keep your key in the root `.env` and out of Git.

Watch the trace for upload, preparation, review and scoring. Click a timestamp to seek, then verify the frames. Results vary by run. Use **Fix playback** for a local WebM preview if your browser cannot decode the original.

## Manual setup on macOS or Linux

From the repository root, create a file named `.env` containing `GEMINI_API_KEY=your_key_here` with your own key. Run these commands in the first terminal.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r smartseek/backend/requirements.txt
.venv/bin/python smartseek/backend/server.py
```

In a second terminal, from the repository root, run

```sh
cd smartseek/frontend
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3001
```

Open http://127.0.0.1:3001. The live Next.js client is in `smartseek/frontend`. The separate top-level `frontend` folder contains the original Vite demo.

## Troubleshooting

- **Connection failed** — check that the Python API is running on 127.0.0.1:8000 and the UI is on port 3001. Close previous server windows before restarting.
- **401 or 403** — check the key in the root `.env`, API access and project permissions, then restart the API.
- **429** — check the Google project's quota and retry when available.
- **Production build** — stop the dev server and run `npm run build` in `smartseek/frontend` after `npm ci`.
