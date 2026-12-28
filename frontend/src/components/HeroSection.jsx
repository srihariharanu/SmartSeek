import React from 'react';
import { ArrowDown, Play, Sparkles, TrendingDown } from 'lucide-react';
import SpatialTimeline3D from './SpatialTimeline3D.jsx';
import { SEVERITY_META, formatTime } from '../data/cases.js';

export default function HeroSection({
  activeCase,
  selectedEvent,
  onSelectEvent,
  currentTime,
  onAnalyzeClick,
}) {
  return (
    <section
      id="top"
      className="relative pt-14 sm:pt-20 pb-12 px-4 sm:px-6 overflow-hidden"
    >
      {/* Centered headline block */}
      <div className="mx-auto max-w-4xl text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-card text-[11px] font-semibold tracking-[0.09em] uppercase text-slate-600 mb-7">
          <span className="w-1.5 h-1.5 rounded-full prismatic-bg" />
          <span>Powered by Gemini Helium &amp; Decision-2 &bull; Agentic 3D Search</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-bold tracking-[-0.035em] leading-[1.05] text-[#0F172A]">
          Your video investigation
          <br className="hidden sm:inline" /> in 3D space
        </h1>

        <p className="mt-5 mx-auto max-w-2xl text-base sm:text-lg leading-relaxed text-[#64748B]">
          Drop any dashcam, CCTV, or lecture feed. Watch Gemini skip hours of boring footage
          agentically and map critical moments in physical 3D space.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onAnalyzeClick}
            className="inline-flex items-center gap-2 rounded-full bg-[#0F172A] hover:bg-slate-800 active:scale-[0.98] text-white text-sm font-medium px-6 py-3 shadow-sm transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Analyze Video (Free)
          </button>
          <a
            href="#cases"
            className="inline-flex items-center gap-2 rounded-full bg-white/85 hover:bg-white border border-slate-200 text-[#0F172A] text-sm font-medium px-6 py-3 shadow-sm transition-all"
          >
            Explore Case Studies
          </a>
        </div>
      </div>

      {/* Interactive 3D Spatial Timeline Stage */}
      <div className="relative mx-auto max-w-6xl mt-10 sm:mt-12">
        {/* Main canvas container seamlessly blended into the alabaster background */}
        <div className="relative h-[380px] sm:h-[460px] lg:h-[500px] w-full rounded-[32px] overflow-hidden border border-slate-200/70 bg-gradient-to-b from-[#F4F7FB]/80 via-[#F8FAFC]/60 to-[#EEF2F6]/85 shadow-glass">
          <SpatialTimeline3D
            activeCase={activeCase}
            selectedEventId={selectedEvent?.id}
            onSelectEvent={onSelectEvent}
            currentTime={currentTime}
            compact
          />

          {/* Subtle top-center legend pills */}
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 hidden sm:flex items-center gap-4 px-4 py-1.5 rounded-full bg-white/80 backdrop-blur-xl border border-slate-200/70 text-[11px] font-medium text-slate-600 shadow-sm">
            {Object.entries(SEVERITY_META).map(([key, meta]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                {meta.label}
              </span>
            ))}
            <span className="h-3 w-px bg-slate-200" />
            <span className="text-slate-400">Drag to orbit</span>
          </div>
        </div>

        {/* Left Floating Frosted Glass Video Preview Card */}
        <div className="hidden md:block absolute left-4 lg:-left-4 bottom-8 w-[248px] glass-card-lg rounded-2xl p-3 animate-float-slow">
          <div className="relative h-28 rounded-xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 flex items-center justify-center">
            {/* Subtle stylized CCTV grid overlay */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/50 backdrop-blur-sm text-[9px] font-semibold tracking-wider text-white/90">
              {activeCase.cameraLabel}
            </span>
            <span className="absolute top-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-semibold text-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              SYNC
            </span>
            <button
              type="button"
              onClick={onAnalyzeClick}
              aria-label="Open investigation workspace"
              className="relative z-10 w-10 h-10 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-md hover:scale-105 transition-transform"
            >
              <Play className="w-4 h-4 ml-0.5 fill-slate-900" />
            </button>
            <span className="absolute bottom-2 right-2 text-[10px] font-medium text-white/85 tabular-nums">
              {formatTime(selectedEvent ? selectedEvent.start : currentTime)} /{' '}
              {formatTime(activeCase.duration)}
            </span>
          </div>
          <div className="mt-2.5 px-0.5">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {activeCase.title}
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {selectedEvent
                ? `Focused: ${selectedEvent.title}`
                : `${activeCase.events.length} spatial events mapped`}
            </p>
          </div>
        </div>

        {/* Right Floating Frosted Glass Token Savings Badge Card */}
        <div className="hidden md:block absolute right-4 lg:-right-4 top-10 w-[264px] glass-card-lg rounded-2xl p-4 animate-float-slower">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                Agentic Efficiency
              </p>
              <p className="mt-1 text-lg font-bold tracking-tight text-[#0F172A]">
                {activeCase.savingsPct}% Token Savings
              </p>
            </div>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 shrink-0">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>

          <p className="mt-1 text-xs font-medium text-slate-500 tabular-nums">
            {activeCase.tokensUsed.toLocaleString()} /{' '}
            {activeCase.tokensBaseline.toLocaleString()} tokens used
          </p>

          {/* Minimal comparison bar */}
          <div className="mt-3 space-y-1.5">
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full prismatic-bg transition-all duration-700"
                style={{ width: `${100 - activeCase.savingsPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-medium text-slate-400">
              <span>{activeCase.framesSkippedPct}% footage skipped</span>
              <span>Gemini Helium</span>
            </div>
          </div>
        </div>

        {/* Mobile compact floating summary cards below canvas */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
          <div className="glass-card rounded-2xl p-3.5 flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Play className="w-3.5 h-3.5 ml-0.5 fill-white" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">{activeCase.title}</p>
              <p className="text-[11px] text-slate-500">{activeCase.events.length} events mapped</p>
            </div>
          </div>
          <div className="glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-900">
                {activeCase.savingsPct}% Token Savings
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {activeCase.tokensUsed.toLocaleString()} /{' '}
                {activeCase.tokensBaseline.toLocaleString()} tokens used
              </p>
            </div>
            <TrendingDown className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
        </div>

        {/* Bottom center scroll indicator pill */}
        <div className="mt-7 flex justify-center">
          <a
            href="#workspace"
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-card text-[11px] font-semibold tracking-[0.08em] uppercase text-slate-500 hover:text-slate-900 transition-colors"
          >
            Scroll to explore 3D timeline
            <ArrowDown className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
