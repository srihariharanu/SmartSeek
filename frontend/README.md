# SmartSeek — Agentic 3D Video Investigation Console

Modern light-mode SaaS frontend for **SmartSeek** (powered by **Gemini Helium** & **Gemini Decision-2**), built with **Vite + React + Tailwind CSS + Three.js / React Three Fiber (`@react-three/fiber`, `@react-three/drei`) + `framer-motion` + `lucide-react`**.

## Run Locally

> Requires Node.js 18+ (`winget install OpenJS.NodeJS.LTS` on Windows).

```powershell
cd frontend
npm install
npm run dev
```

*(On Windows PowerShell where script execution policy blocks `npm.ps1`, use `npm.cmd install` and `npm.cmd run dev`.)*

Production build:

```powershell
npm run build
npm run preview
```

Open **http://localhost:5173/** in your browser.

## Environment Variables

Copy `.env.example` to `.env`:

```env
VITE_API_URL=http://localhost:8000
VITE_USE_MOCK=false
```

Mock mode is toggled via `export const USE_MOCK = true;` in `src/api/investigate.js` so the UI works end-to-end with simulated SSE streaming even before connecting a live FastAPI backend.

## Backend SSE Contract

`POST ${VITE_API_URL}/api/investigate`

Request JSON:
```json
{
  "video_url": "https://example.com/video.mp4",
  "query": "Find sudden braking or lane encroachments"
}
```

Streamed SSE response (`text/event-stream`):
```text
data: {"type": "event", "data": {"id": "evt_1", "seconds": 42, "timestamp": "00:42", "label": "Red-light violation", "severity": 3, "event_type": "violation", "is_real_match": 0.94}}

data: {"type": "done", "usage": {"tokens_used": 1840, "static_estimate": 12000}}
```

## Key Features

- **Stitch Light-Mode Design System:** `#F9FAFB` canvas, `#FFFFFF` surface cards, `1px solid #E5E7EB` borders, `#111827` primary actions, `#4F46E5` indigo focus/selection rings, `Inter` + `JetBrains Mono` (`tabular-nums`), and semantic severity badges (Routine `#10B981`, Moderate `#F59E0B`, Critical `#EF4444`).
- **ColorOS-Inspired Elastic Spring Physics (`framer-motion`):**
  - Shared spring presets in `src/utils/motion.js` (`ELASTIC_SPRING`, `RUBBER_BAND`, `GENTLE_SETTLE`).
  - Rubber-band drag & snap-back cards across Landing, KPIs, Case Studies, and Evidence Case Board.
  - Elastic pull-to-stretch timeline scrubber (`scaleX` resistance past `00:00` or video end) and overscroll-contained trace/board lists.
  - Shared-element `layoutId` sliding pills for severity filters, case categories, diagnostics tabs, and the **List | Timeline | 3D View** switcher.
  - Tactile squish buttons, spring-animated **Export Report** modal, and `<MotionConfig reducedMotion="user">` accessibility support.
- **Interactive 3D Spatial Timeline:** React Three Fiber ribbon with elastic bounce pop-in physics for streamed SSE nodes, hover/selected tooltips, click-to-seek, and WebGL error fallback.
- **Persistent Pinning & Export:** Pinned moments persist in `localStorage` and populate **Export Report** with **Download JSON**, **Download Markdown**, and **Print / Save PDF** (`window.print()`).

## Structure

- `src/App.jsx` — Unified app shell (`240px` collapsible sidebar, `56px` sticky header, `<MotionConfig>`, routing, SSE orchestration, `localStorage` pinning).
- `src/components/LandingView.jsx` — Spatial overview hero, preview card, embedded 3D event timeline, and token savings meter.
- `src/components/InvestigationConsole.jsx` — 4-card KPI row, synced video player + elastic scrubber, **List / Timeline / 3D View**, Live Agent Trace / Token Comparison tabs, and Evidence Case Board.
- `src/components/CaseStudiesGallery.jsx` — Category-filtered gallery launching curated demos straight into the console.
- `src/components/ExportModal.jsx` — Animated evidence export modal with JSON, Markdown, and PDF print support.
- `src/components/TimelineScene3D.jsx` — Live Three.js / R3F 3D spatial timeline with under-damped node spring physics.
- `src/api/investigate.js` — Mock-first buffered SSE client for `POST /api/investigate`.
- `src/data/cases.js` — Preset case studies, severity metadata, and timestamp formatters.
- `src/utils/motion.js` — Shared elastic spring presets and tactile interaction helpers.
