/**
 * SmartSeek Investigation API Client (SSE Streaming)
 *
 * Enforced contract:
 *   POST ${API_BASE_URL}/api/investigate
 *   Request JSON: { "video_url": string, "query": string }
 *   Response SSE (text/event-stream):
 *     data: {"type": "event", "data": {"id": "evt_1", "seconds": 42, "timestamp": "00:42", "label": "...", "severity": 3, "event_type": "...", "is_real_match": 0.94}}
 *     data: {"type": "done", "usage": {"tokens_used": 1840, "static_estimate": 12000}}
 */

import { formatTime } from '../data/cases.js';

export const USE_MOCK =
  String(import.meta.env?.VITE_USE_MOCK ?? 'false').toLowerCase() === 'true';

export const API_BASE_URL = (
  import.meta.env?.VITE_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

export const INVESTIGATE_ENDPOINT = `${API_BASE_URL}/api/investigate`;

const SEVERITY_NUMBER_MAP = {
  1: 'routine',
  2: 'moderate',
  3: 'critical',
};

/**
 * Map a numeric or string severity value to the UI's semantic severity key.
 */
export function mapSeverity(rawSeverity) {
  if (typeof rawSeverity === 'number') {
    return SEVERITY_NUMBER_MAP[rawSeverity] || (rawSeverity >= 3 ? 'critical' : rawSeverity >= 2 ? 'moderate' : 'routine');
  }
  const normalized = String(rawSeverity || '').toLowerCase();
  if (normalized === 'critical' || normalized === 'high' || normalized === '3') return 'critical';
  if (normalized === 'moderate' || normalized === 'medium' || normalized === '2') return 'moderate';
  return 'routine';
}

/**
 * Convert a backend SSE `event.data` payload into the shape used by
 * the 3D Spatial Timeline and Detected Events inspector.
 */
export function normalizeBackendEvent(raw, durationSeconds = 120) {
  const seconds = Math.max(0, Number(raw?.seconds ?? raw?.start ?? 0) || 0);
  const severityKey = mapSeverity(raw?.severity);
  const endSeconds = Math.min(
    Math.max(durationSeconds, seconds + 6),
    Number(raw?.end ?? seconds + 6)
  );
  const confidence =
    typeof raw?.is_real_match === 'number'
      ? Math.max(0, Math.min(1, raw.is_real_match))
      : typeof raw?.confidence === 'number'
      ? Math.max(0, Math.min(1, raw.confidence))
      : 0.9;

  return {
    id: String(raw?.id || `evt_${seconds}_${Date.now()}`),
    title: String(raw?.label || raw?.title || 'Detected moment'),
    severity: severityKey,
    severityLevel: typeof raw?.severity === 'number' ? raw.severity : severityKey === 'critical' ? 3 : severityKey === 'moderate' ? 2 : 1,
    start: seconds,
    end: endSeconds,
    seconds,
    timestamp: raw?.timestamp || formatTime(seconds),
    event_type: String(raw?.event_type || 'detection'),
    is_real_match: confidence,
    confidence,
    lane: String(raw?.lane || raw?.event_type || 'Camera Feed'),
    description: String(
      raw?.description ||
        `Gemini flagged "${raw?.label || 'event'}" (${raw?.event_type || 'match'}) at ${
          raw?.timestamp || formatTime(seconds)
        }.`
    ),
    agentAction: String(
      raw?.agentAction ||
        `Decision-2 match: ${Math.round(confidence * 100)}% (${raw?.event_type || 'event'})`
    ),
  };
}

/**
 * Extract and parse a single SSE block (lines separated by `\n`, delimited by `\n\n`).
 * Returns `null` for comments, empty blocks, or keep-alive pings.
 */
function parseSseBlock(block) {
  const lines = block.split('\n');
  const dataLines = [];

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('data:')) {
      // Strip optional single space after "data:" per SSE spec
      dataLines.push(line.slice(5).replace(/^ /, ''));
    }
  }

  if (dataLines.length === 0) return null;

  const jsonStr = dataLines.join('\n').trim();
  if (!jsonStr || jsonStr === '[DONE]') return null;

  try {
    return JSON.parse(jsonStr);
  } catch (err) {
    console.error('[SmartSeek SSE] Failed to parse JSON payload:', jsonStr, err);
    throw new Error(`Malformed SSE JSON payload received from backend: ${jsonStr.slice(0, 120)}`);
  }
}

/**
 * Emit a demo case using the exact same SSE callback contract.
 */
export async function streamDemoInvestigation({
  demoCase,
  onEvent,
  onDone,
  signal,
  delayMs = 260,
}) {
  for (const ev of demoCase.events) {
    if (signal?.aborted) return;
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, delayMs);
      signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true }
      );
    });
    if (signal?.aborted) return;

    const severityNum =
      ev.severity === 'critical' ? 3 : ev.severity === 'moderate' ? 2 : 1;

    onEvent?.({
      type: 'event',
      data: {
        id: ev.id,
        seconds: ev.start,
        timestamp: formatTime(ev.start),
        label: ev.title,
        severity: severityNum,
        event_type: ev.lane?.toLowerCase().includes('lane') ? 'traffic' : 'detection',
        is_real_match: ev.confidence,
        description: ev.description,
        end: ev.end,
        lane: ev.lane,
        agentAction: ev.agentAction,
      },
    });
  }

  if (signal?.aborted) return;
  onDone?.({
    type: 'done',
    usage: {
      tokens_used: demoCase.tokensUsed,
      static_estimate: demoCase.tokensBaseline,
    },
  });
}

/**
 * Stream investigation results from POST /api/investigate via fetch + ReadableStream.
 * Safely buffers SSE chunks across `reader.read()` boundaries.
 */
export async function streamInvestigation({
  videoUrl,
  query,
  onEvent,
  onDone,
  onError,
  signal,
  useMock = USE_MOCK,
  demoCase = null,
}) {
  const payload = {
    video_url: String(videoUrl ?? '').trim(),
    query: String(query ?? '').trim(),
  };

  if (useMock && demoCase) {
    return streamDemoInvestigation({ demoCase, onEvent, onDone, signal });
  }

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
    console.error('[SmartSeek API] Network error contacting backend:', {
      endpoint: INVESTIGATE_ENDPOINT,
      payload,
      error: networkErr,
    });
    const friendly = new Error(
      `Cannot reach backend at ${INVESTIGATE_ENDPOINT}. Ensure FastAPI is running on port 8000 with CORS enabled.`
    );
    friendly.code = 'NETWORK_ERROR';
    onError?.(friendly);
    throw friendly;
  }

  if (!response.ok) {
    let bodyText = '';
    try {
      bodyText = await response.text();
    } catch {
      bodyText = '<unreadable response body>';
    }

    console.error(`[SmartSeek API] HTTP ${response.status} from ${INVESTIGATE_ENDPOINT}`, {
      status: response.status,
      statusText: response.statusText,
      requestBody: payload,
      responseBody: bodyText,
    });

    const friendly = new Error(
      response.status === 422
        ? `Backend rejected request (HTTP 422 Validation Error). Check console for response body.`
        : `Backend returned HTTP ${response.status} ${response.statusText || ''}`.trim()
    );
    friendly.status = response.status;
    friendly.body = bodyText;
    onError?.(friendly);
    throw friendly;
  }

  if (!response.body) {
    const friendly = new Error('Backend response did not include a readable SSE stream body.');
    onError?.(friendly);
    throw friendly;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let sawDone = false;

  const processBlock = (block) => {
    const parsed = parseSseBlock(block);
    if (!parsed || typeof parsed !== 'object') return;

    if (parsed.type === 'event' && parsed.data) {
      onEvent?.(parsed);
    } else if (parsed.type === 'done') {
      sawDone = true;
      onDone?.(parsed);
    } else if (parsed.type === 'error') {
      throw new Error(parsed.message || parsed.error || 'Backend reported a stream error.');
    } else {
      console.debug('[SmartSeek SSE] Ignored unrecognized event payload:', parsed);
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      // Normalize CRLF line endings so splitting on \n\n works reliably on Windows/Python
      buffer = buffer.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

      let delimiterIndex = buffer.indexOf('\n\n');
      while (delimiterIndex !== -1) {
        const block = buffer.slice(0, delimiterIndex);
        buffer = buffer.slice(delimiterIndex + 2);
        if (block.trim()) {
          processBlock(block);
        }
        delimiterIndex = buffer.indexOf('\n\n');
      }
    }

    // Flush any final decoded bytes and trailing block without ending \n\n
    buffer += decoder.decode();
    buffer = buffer.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    if (buffer.trim()) {
      processBlock(buffer);
    }

    if (!sawDone) {
      onDone?.({
        type: 'done',
        usage: null,
        incomplete: true,
      });
    }
  } catch (streamErr) {
    if (streamErr?.name === 'AbortError') return;
    console.error('[SmartSeek SSE] Stream failed mid-flight:', streamErr);
    onError?.(streamErr);
    throw streamErr;
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // ignore if already released
    }
  }
}
