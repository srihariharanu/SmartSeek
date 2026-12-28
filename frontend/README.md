# SmartSeek — 3D Video Investigation Frontend

Production-quality **light-mode spatial gallery** frontend for SmartSeek, built with **Vite + React + Tailwind CSS + Three.js / React Three Fiber (`@react-three/fiber`, `@react-three/drei`) + `lucide-react`**.

## Run Locally

> Requires Node.js 18+ (`winget install OpenJS.NodeJS.LTS` on Windows).

```powershell
cd frontend
npm install
npm run dev
```

For a production build:

```powershell
npm run build
npm run preview
```

## Structure

- `src/components/Navbar.jsx` — Minimal frosted-glass navigation bar with geometric prismatic SmartSeek logo, `ENGINE` badge, and primary CTA.
- `src/components/HeroSection.jsx` — Spatial landing hero with floating Video Preview and Token Savings cards flanking the live 3D timeline stage.
- `src/components/SpatialTimeline3D.jsx` — Interactive Three.js / R3F 3D timeline ribbon with skipped ghost segments, severity pillars (`routine` / `moderate` / `critical`), hover/select tooltips, playhead cursor, and offline-safe studio lighting.
- `src/components/InvestigationWorkspace.jsx` — Prompt bar, drag-and-drop local `.mp4` preview, synced playhead scrubber, simulated agentic scan trace, severity filters, and event evidence inspector.
- `src/components/CaseStudies.jsx` — 3 curated investigation feeds (Street CCTV, Dashcam Feed, Lecture Archive).
- `src/components/HowItWorks.jsx` — 3-step pipeline overview (Gemini Helium → Decision-2 → 3D Evidence Ribbon).
- `src/data/cases.js` — Case datasets, severity palette tokens, and quick prompt presets.
