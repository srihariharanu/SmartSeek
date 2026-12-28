# SmartSeek Stream Test

Minimal Python smoke test verifying Gemini agentic video understanding with `gemini-helium` using the Interactions API (`stream=True`).

## Setup

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r streamtest/requirements.txt
copy streamtest\.env.example .env
# Fill in GEMINI_API_KEY in .env
```

## Run

```powershell
.\.venv\Scripts\python.exe streamtest/smoke_test.py path\to\video.mp4
```

Raw streamed SSE events are written to `streamtest/stream_log.jsonl` (gitignored).

## Key Findings (77s street CCTV clip)

- **`processing_call` / `processing_result` events appear**: `step.start` (`id` / `call_id`, `type`) and `step.delta` (`signature`, `type`).
- **No explicit start/end timestamp ranges** are exposed inside `processing_call`, `processing_result`, or `thought` SSE payloads — only opaque base64 `signature` hashes. Coverage maps cannot be driven directly from those events.
- **Token accounting** confirms server-side agentic video access:
  - `total_input_tokens`: 500 (`text`)
  - `total_tool_use_tokens`: 3,534 (`video`: 2,769, `text`: 765)
  - `total_thought_tokens`: 342
  - `total_output_tokens`: 266 (`text`)
  - `total_tokens`: 4,642
- **Operational note**: `gemini-helium` can experience high-demand spikes (`service_unavailable` or long open SSE stalls after `processing_result`); use generous timeouts and retry logic.
