/**
 * SmartSeek Mock-First Investigation API Layer (SSE Streaming)
 *
 * Exact Backend Contract:
 *   POST ${API_BASE_URL}/api/investigate
 *   Request JSON: { "video_url": string, "query": string }
 *   Response SSE (text/event-stream):
 *     data: {"type": "event", "data": {"id": "evt_1", "seconds": 42, "timestamp": "00:42", "label": "...", "severity": 3, "event_type": "violation", "is_real_match": 0.94}}
 *     data: {"type": "done", "usage": {"tokens_used": 1840, "static_estimate": 12000}}
 */

import { formatTime } from '../data/cases.js';

export const USE_MOCK = true;

export const API_BASE_URL = (
  import.meta.env?.VITE_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

export const INVESTIGATE_ENDPOINT = `${API_BASE_URL}/api/investigate`;

function normalizeEventPayload(raw, fallbackThumbnail = '/images/console-demo.png') {
  const seconds = Math.max(0, Number(raw?.seconds ?? 0) || 0);
  const sevNum = typeof raw?.severity === 'number' ? raw.severity : 1;
  return {
    id: String(raw?.id || `evt_${seconds}_${Date.now()}`),
    seconds,
    timestamp: String(raw?.timestamp || formatTime(seconds)),
    label: String(raw?.label || 'Detected event'),
    severity: sevNum >= 3 ? 3 : sevNum === 2 ? 2 : 1,
    event_type: String(raw?.event_type || 'detection'),
    is_real_match:
      typeof raw?.is_real_match === 'number'
        ? Math.max(0, Math.min(1, raw.is_real_match))
        : 0.9,
    thumbnail: raw?.thumbnail || fallbackThumbnail,
  };
}

function parseSseBlock(block) {
  const lines = block.split('\n');
  const dataLines = [];

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).replace(/^ /, ''));
    }
  }

  if (dataLines.length === 0) return null;
  const jsonStr = dataLines.join('\n').trim();
  if (!jsonStr || jsonStr === '[DONE]') return null;

  try {
    return JSON.parse(jsonStr);
  } catch (err) {
    console.error('[SmartSeek SSE] Malformed JSON payload:', jsonStr, err);
    throw new Error(`Malformed SSE JSON payload: ${jsonStr.slice(0, 100)}`);
  }
}

/**
 * Stream mock investigation events one by one using the exact backend JSON contract.
 */
export async function streamDemoInvestigation({
  demoCase,
  onEvent,
  onTrace,
  onDone,
  signal,
  delayMs = 420,
}) {
  const sleep = (ms) =>
    new Promise((resolve) => {
      const t = setTimeout(resolve, ms);
      signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(t);
          resolve();
        },
        { once: true }
      );
    });

  const events = demoCase?.events || [];
  const traces = demoCase?.traces || [];

  for (let i = 0; i < events.length; i += 1) {
    if (signal?.aborted) return;
    await sleep(delayMs);
    if (signal?.aborted) return;

    if (traces[i]) {
      onTrace?.(traces[i]);
    }

    onEvent?.({
      type: 'event',
      data: normalizeEventPayload(events[i], demoCase?.thumbnail),
    });
  }

  if (signal?.aborted) return;
  await sleep(220);
  if (signal?.aborted) return;

  onDone?.({
    type: 'done',
    usage: {
      tokens_used: demoCase?.tokensUsed ?? 1420,
      static_estimate: demoCase?.tokensBaseline ?? 9100,
    },
  });
}

/**
 * Run investigation against FastAPI SSE backend (or mock stream when USE_MOCK is true).
 */
export async function streamInvestigation({
  videoUrl,
  query,
  demoCase,
  onEvent,
  onTrace,
  onDone,
  onError,
  signal,
  useMock = USE_MOCK,
}) {
  if (useMock) {
    return streamDemoInvestigation({
      demoCase,
      onEvent,
      onTrace,
      onDone,
      signal,
    });
  }

  const payload = {
    video_url: String(videoUrl ?? '').trim(),
    query: String(query ?? '').trim(),
  };

  let response;
  try {
    response = await fetch(INVESTIGATE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (networkErr) {
    if (networkErr?.name === 'AbortError') return;
    console.error('[SmartSeek API] Network error:', {
      endpoint: INVESTIGATE_ENDPOINT,
      payload,
      error: networkErr,
    });
    const err = new Error(`Cannot reach backend at ${INVESTIGATE_ENDPOINT}`);
    err.code = 'NETWORK_ERROR';
    onError?.(err);
    throw err;
  }

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '<unreadable body>');
    console.error(`[SmartSeek API] HTTP ${response.status} from ${INVESTIGATE_ENDPOINT}`, {
      status: response.status,
      requestBody: payload,
      responseBody: bodyText,
    });
    const err = new Error(
      response.status === 422
        ? 'HTTP 422 Validation Error from FastAPI. Check console for details.'
        : `Backend returned HTTP ${response.status}`
    );
    err.status = response.status;
    err.body = bodyText;
    onError?.(err);
    throw err;
  }

  if (!response.body) {
    const err = new Error('Response body is empty — expected text/event-stream.');
    onError?.(err);
    throw err;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let sawDone = false;

  const processBlock = (block) => {
    const parsed = parseSseBlock(block);
    if (!parsed || typeof parsed !== 'object') return;

    if (parsed.type === 'event' && parsed.data) {
      const normalized = normalizeEventPayload(parsed.data, demoCase?.thumbnail);
      onTrace?.({
        timestamp: normalized.timestamp,
        text: `${normalized.label} (${Math.round(normalized.is_real_match * 100)}% match)`,
        tokens: 340,
        tone: normalized.severity === 3 ? 'accent' : normalized.severity === 2 ? 'moderate' : 'routine',
      });
      onEvent?.({ type: 'event', data: normalized });
    } else if (parsed.type === 'done') {
      sawDone = true;
      onDone?.(parsed);
    } else if (parsed.type === 'error') {
      throw new Error(parsed.message || parsed.error || 'Backend SSE stream error');
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      buffer = buffer.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

      let splitIdx = buffer.indexOf('\n\n');
      while (splitIdx !== -1) {
        const block = buffer.slice(0, splitIdx);
        buffer = buffer.slice(splitIdx + 2);
        if (block.trim()) processBlock(block);
        splitIdx = buffer.indexOf('\n\n');
      }
    }

    buffer += decoder.decode();
    buffer = buffer.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (buffer.trim()) processBlock(buffer);

    if (!sawDone) {
      onDone?.({ type: 'done', usage: null, incomplete: true });
    }
  } catch (streamErr) {
    if (streamErr?.name === 'AbortError') return;
    console.error('[SmartSeek SSE] Stream error:', streamErr);
    onError?.(streamErr);
    throw streamErr;
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // already released
    }
  }
}
