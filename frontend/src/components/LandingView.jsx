import React from 'react';
import { motion } from 'framer-motion';
import TimelineScene3D from './TimelineScene3D.jsx';
import {
  ELASTIC_SPRING,
  GENTLE_SETTLE,
  RUBBER_CARD_PROPS,
  SQUISH_BUTTON,
} from '../utils/motion.js';

export default function LandingView({
  activeCase,
  selectedEvent,
  onSelectEvent,
  currentTime,
  onAnalyzeVideo,
  onExploreCases,
}) {
  return (
    <main className="flex-1 w-full max-w-7xl mx-auto p-6 flex flex-col gap-6">
      {/* Hero Card */}
      <motion.section
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={GENTLE_SETTLE}
        className="bg-surface border border-outline-variant rounded-md p-8 lg:p-10 flex flex-col items-center text-center gap-4"
      >
        <motion.span
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={ELASTIC_SPRING}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-container text-on-accent-container font-mono text-mono-sm"
        >
          POWERED BY GEMINI HELIUM &amp; DECISION-2 • AGENTIC 3D SEARCH
        </motion.span>
        <h1 className="font-headline text-display-lg-mobile sm:text-display-lg text-on-surface text-balance max-w-2xl">
          Your video investigation in 3D space
        </h1>
        <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-2xl">
          Drop any dashcam, CCTV, or lecture feed. Watch Gemini skip boring footage agentically and map critical moments in physical 3D space.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <motion.button
            {...SQUISH_BUTTON}
            type="button"
            onClick={onAnalyzeVideo}
            className="px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-body text-label-lg transition-colors"
          >
            Analyze Video (Free)
          </motion.button>
          <motion.button
            {...SQUISH_BUTTON}
            type="button"
            onClick={onExploreCases}
            className="px-5 py-2.5 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container font-body text-label-lg transition-colors"
          >
            Explore Case Studies
          </motion.button>
        </div>
      </motion.section>

      {/* Interactive 3D Focal Stage + Rubber-Band Bento Row */}
      <section aria-label="Spatial 3D Timeline Preview" className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Floating Preview Card (Rubber-band draggable) */}
        <motion.div
          {...RUBBER_CARD_PROPS}
          className="lg:col-span-4 bg-surface border border-outline-variant rounded-md p-4 flex flex-col justify-between gap-2 cursor-grab active:cursor-grabbing hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {activeCase.feedLabel}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-severity-critical-container text-on-severity-critical-container font-body text-label-sm">
              Critical
            </span>
          </div>
          <button
            type="button"
            onClick={onAnalyzeVideo}
            className="rounded overflow-hidden aspect-video border border-outline-variant text-left group"
          >
            <img
              src="/images/landing-hero.png"
              alt="Dashcam preview"
              draggable="false"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-150"
            />
          </button>
          <div className="flex items-center justify-between">
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {selectedEvent?.timestamp || '00:42'}
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {Math.round((selectedEvent?.is_real_match ?? 0.94) * 100)}% match
            </span>
          </div>
        </motion.div>

        {/* Center: Live Interactive 3D Timeline Stage */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...GENTLE_SETTLE, delay: 0.08 }}
          className="lg:col-span-4 bg-surface border border-outline-variant rounded-md p-4 flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">3D Event Timeline</h2>
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {activeCase.events.length} pins
            </span>
          </div>

          <div className="h-44 rounded overflow-hidden border border-outline-variant bg-background">
            <TimelineScene3D
              events={activeCase.events}
              duration={activeCase.duration}
              currentTime={currentTime}
              selectedEventId={selectedEvent?.id}
              onSelectEvent={(ev) => onSelectEvent(ev)}
              compact
            />
          </div>

          <div className="flex items-center justify-between font-mono text-mono-sm text-on-surface-variant tabular-nums">
            <span>00:14 Mod</span>
            <span className="text-on-surface">00:42 Crit</span>
            <span>01:28 Rout</span>
          </div>
        </motion.div>

        {/* Right: Token Savings Card (Rubber-band draggable) */}
        <motion.div
          {...RUBBER_CARD_PROPS}
          className="lg:col-span-4 bg-surface border border-outline-variant rounded-md p-4 flex flex-col justify-between gap-2 cursor-grab active:cursor-grabbing hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Token Savings</h2>
            <span className="px-2 py-0.5 rounded-full bg-severity-routine-container text-on-severity-routine-container font-mono text-mono-sm tabular-nums">
              ↓ {activeCase.savingsPct}% vs static
            </span>
          </div>
          <div>
            <p className="font-headline text-display-lg text-on-surface tabular-nums">
              {activeCase.savingsPct}%
            </p>
            <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {activeCase.tokensUsed.toLocaleString()} / {activeCase.tokensBaseline.toLocaleString()} tokens used
            </p>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: activeCase.savingsPct / 100 }}
              transition={ELASTIC_SPRING}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full rounded-full bg-severity-routine"
            />
          </div>
        </motion.div>
      </section>
    </main>
  );
}
