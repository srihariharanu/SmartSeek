import React, { useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import {
  AlertTriangle,
  Pause,
  Play,
  Search,
  SkipForward,
  Upload,
  X,
} from 'lucide-react';
import TimelineScene3D from './TimelineScene3D.jsx';
import {
  SEVERITY_META,
  formatTime,
  severityKeyFromValue,
} from '../data/cases.js';
import {
  ELASTIC_SPRING,
  RUBBER_BAND,
  RUBBER_CARD_PROPS,
  RUBBER_CARD_Y_PROPS,
  SQUISH_BUTTON,
} from '../utils/motion.js';

export default function InvestigationConsole({
  activeCase,
  events,
  traces,
  selectedEvent,
  onSelectEvent,
  currentTime,
  setCurrentTime,
  pinnedIds,
  onTogglePin,
  viewMode,
  isStreaming,
  streamError,
  onDismissError,
  onLoadDemo,
  uploadedVideoUrl,
  onUploadFile,
}) {
  const [diagTab, setDiagTab] = useState('trace');
  const [sevFilter, setSevFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [scrubOrigin, setScrubOrigin] = useState('center');
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const scrubberRef = useRef(null);
  const isScrubbingRef = useRef(false);
  const speeds = [1, 1.5, 2, 0.5];

  // Elastic pull-to-stretch motion values for timeline scrubber overscroll
  const rawStretchX = useMotionValue(1);
  const stretchX = useSpring(rawStretchX, RUBBER_BAND);

  const duration = activeCase.duration || 134;
  const progressPct = Math.max(0, Math.min(100, (currentTime / duration) * 100));

  const counts = useMemo(() => {
    let critical = 0;
    let moderate = 0;
    let routine = 0;
    let peak = 0;
    events.forEach((ev) => {
      const k = severityKeyFromValue(ev.severity);
      if (k === 'critical') critical += 1;
      else if (k === 'moderate') moderate += 1;
      else routine += 1;
      if ((ev.is_real_match || 0) > peak) peak = ev.is_real_match;
    });
    return { critical, moderate, routine, peak };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      const k = severityKeyFromValue(ev.severity);
      if (sevFilter !== 'all' && k !== sevFilter) return false;
      if (q && !`${ev.label} ${ev.event_type} ${ev.timestamp}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [events, sevFilter, searchQuery]);

  const handleSeekEvent = (ev) => {
    onSelectEvent(ev);
    const secs = Number(ev.seconds || 0);
    setCurrentTime(secs);
    if (videoRef.current && uploadedVideoUrl) {
      videoRef.current.currentTime = secs;
    }
  };

  const applyScrubPointer = (clientX) => {
    if (!scrubberRef.current) return;
    const rect = scrubberRef.current.getBoundingClientRect();
    const rawPct = (clientX - rect.left) / rect.width;

    if (rawPct < 0) {
      const over = Math.min(1, Math.abs(rawPct));
      setScrubOrigin('right center');
      rawStretchX.set(1 + over * 0.08);
      setCurrentTime(0);
    } else if (rawPct > 1) {
      const over = Math.min(1, rawPct - 1);
      setScrubOrigin('left center');
      rawStretchX.set(1 + over * 0.08);
      setCurrentTime(duration);
    } else {
      rawStretchX.set(1);
      const secs = Math.floor(rawPct * duration);
      setCurrentTime(secs);
      if (videoRef.current && uploadedVideoUrl) {
        videoRef.current.currentTime = secs;
      }
    }
  };

  const handleScrubPointerDown = (e) => {
    isScrubbingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    applyScrubPointer(e.clientX);
  };

  const handleScrubPointerMove = (e) => {
    if (!isScrubbingRef.current) return;
    applyScrubPointer(e.clientX);
  };

  const handleScrubPointerUp = (e) => {
    if (!isScrubbingRef.current) return;
    isScrubbingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    // Elastic snap back to natural width
    rawStretchX.set(1);
  };

  const handlePlayToggle = () => {
    if (uploadedVideoUrl && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const handleSpeedCycle = () => {
    const nextIdx = (speedIdx + 1) % speeds.length;
    setSpeedIdx(nextIdx);
    if (videoRef.current) {
      videoRef.current.playbackRate = speeds[nextIdx];
    }
  };

  const handleStepForward = () => {
    const next = Math.min(duration, currentTime + 2);
    setCurrentTime(next);
    if (videoRef.current && uploadedVideoUrl) {
      videoRef.current.currentTime = next;
    }
  };

  const agenticWidthPct =
    activeCase.tokensBaseline > 0
      ? Math.max(6, Math.round((activeCase.tokensUsed / activeCase.tokensBaseline) * 100))
      : 16;

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto p-6 flex flex-col gap-4">
      {/* Non-blocking API error banner */}
      {streamError && (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: -10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={ELASTIC_SPRING}
          className="rounded-md border border-severity-moderate bg-severity-moderate-container px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-on-severity-moderate-container mt-0.5 shrink-0" />
            <div>
              <p className="font-body text-label-lg text-on-severity-moderate-container">
                {streamError.message}
              </p>
              {streamError.detail && (
                <p className="font-mono text-mono-sm text-on-severity-moderate-container/80 mt-0.5">
                  {streamError.detail}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              {...SQUISH_BUTTON}
              type="button"
              onClick={onLoadDemo}
              className="px-3 py-1 rounded bg-primary text-on-primary font-body text-label-sm hover:bg-primary-container transition-colors"
            >
              Load Demo Data
            </motion.button>
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Dismiss error"
              className="p-1 rounded text-on-severity-moderate-container hover:bg-surface/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}

      {/* Top 4-Card KPI Row with tactile rubber-band drag & snap-back */}
      <section aria-label="Key Investigation Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <motion.article
          {...RUBBER_CARD_PROPS}
          className="bg-surface border border-outline-variant rounded-md p-4 hover:shadow-sm cursor-grab active:cursor-grabbing flex flex-col justify-between gap-1"
        >
          <span className="font-body text-label-sm text-on-surface-variant">Events Detected</span>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {events.length}
          </span>
          <span className="font-body text-body-md text-on-surface-variant">
            {counts.critical} Critical • {counts.moderate} Moderate • {counts.routine} Routine
          </span>
        </motion.article>

        <motion.article
          {...RUBBER_CARD_PROPS}
          className="bg-surface border border-outline-variant rounded-md p-4 hover:shadow-sm cursor-grab active:cursor-grabbing flex flex-col justify-between gap-1"
        >
          <span className="font-body text-label-sm text-on-surface-variant">Agentic Tokens Used</span>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">
              {activeCase.tokensUsed.toLocaleString()}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-severity-routine-container text-on-severity-routine-container font-mono text-mono-sm tabular-nums">
              ↓ {activeCase.savingsPct}% vs static
            </span>
          </div>
          <span className="font-body text-body-md text-on-surface-variant">
            Gemini Helium adaptive
          </span>
        </motion.article>

        <motion.article
          {...RUBBER_CARD_PROPS}
          className="bg-surface border border-outline-variant rounded-md p-4 hover:shadow-sm cursor-grab active:cursor-grabbing flex flex-col justify-between gap-1"
        >
          <span className="font-body text-label-sm text-on-surface-variant">Static 1 FPS Baseline</span>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {activeCase.tokensBaseline.toLocaleString()}
          </span>
          <span className="font-body text-body-md text-on-surface-variant">
            Skipped {activeCase.skippedPct}% of footage
          </span>
        </motion.article>

        <motion.article
          {...RUBBER_CARD_PROPS}
          className="bg-surface border border-outline-variant rounded-md p-4 hover:shadow-sm cursor-grab active:cursor-grabbing flex flex-col justify-between gap-1"
        >
          <span className="font-body text-label-sm text-on-surface-variant">Peak Confidence</span>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {events.length > 0 ? `${Math.round(counts.peak * 100)}%` : '—'}
          </span>
          <span className="font-body text-body-md text-on-surface-variant">
            Gemini Decision-2
          </span>
        </motion.article>
      </section>

      {/* Main Split Canvas (8 / 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left (8 cols) */}
        <section className="lg:col-span-8 flex flex-col gap-4">
          {viewMode === '3d' ? (
            <motion.div
              key="view-3d"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={ELASTIC_SPRING}
              className="bg-surface border border-outline-variant rounded-md overflow-hidden"
            >
              <div className="px-4 py-2.5 border-b border-outline-variant flex items-center justify-between">
                <span className="font-body text-label-lg text-on-surface">
                  3D Spatial Event Timeline
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {events.length} nodes • Click any pin to seek
                </span>
              </div>
              <div className="h-[420px] bg-background">
                <TimelineScene3D
                  events={events}
                  duration={duration}
                  currentTime={currentTime}
                  selectedEventId={selectedEvent?.id}
                  onSelectEvent={handleSeekEvent}
                />
              </div>
            </motion.div>
          ) : viewMode === 'list' ? (
            <motion.div
              key="view-list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={ELASTIC_SPRING}
              className="bg-surface border border-outline-variant rounded-md overflow-hidden"
            >
              <div className="px-4 py-2.5 border-b border-outline-variant flex items-center justify-between">
                <span className="font-body text-label-lg text-on-surface">Event Index</span>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {filteredEvents.length} rows
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface-container-low border-b border-outline-variant">
                    <tr className="font-body text-label-sm text-on-surface-variant">
                      <th className="py-2.5 px-4">Timestamp</th>
                      <th className="py-2.5 px-4">Severity</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Finding</th>
                      <th className="py-2.5 px-4 text-right">Match</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {filteredEvents.map((ev) => {
                      const k = severityKeyFromValue(ev.severity);
                      const meta = SEVERITY_META[k];
                      const active = selectedEvent?.id === ev.id;
                      return (
                        <tr
                          key={ev.id}
                          onClick={() => handleSeekEvent(ev)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-accent-container/40' : 'hover:bg-surface-container-low'
                          }`}
                        >
                          <td className="py-2.5 px-4 font-mono text-mono-sm text-on-surface tabular-nums">
                            {ev.timestamp}
                          </td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-body text-label-sm ${meta.bgClass} ${meta.textClass}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-mono-sm text-on-surface-variant">
                            {ev.event_type}
                          </td>
                          <td className="py-2.5 px-4 font-body text-body-md text-on-surface">
                            {ev.label}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-mono-sm text-on-surface-variant text-right tabular-nums">
                            {Math.round((ev.is_real_match || 0.9) * 100)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="view-timeline"
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={ELASTIC_SPRING}
              className="bg-surface border border-outline-variant rounded-md overflow-hidden"
            >
              <div className="relative aspect-video bg-primary">
                {uploadedVideoUrl ? (
                  <video
                    ref={videoRef}
                    src={uploadedVideoUrl}
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <img
                    src={selectedEvent?.thumbnail || activeCase.thumbnail || '/images/console-demo.png'}
                    alt={activeCase.title}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-primary/80 via-primary/35 to-transparent pointer-events-none" />

                <div className="absolute inset-x-4 bottom-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <motion.button
                      {...SQUISH_BUTTON}
                      type="button"
                      onClick={handlePlayToggle}
                      aria-label={isPlaying ? 'Pause video' : 'Play video'}
                      className="w-8 h-8 rounded-full bg-surface text-on-surface flex items-center justify-center hover:bg-surface-container transition-colors"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                    </motion.button>
                    <motion.button
                      {...SQUISH_BUTTON}
                      type="button"
                      onClick={handleSpeedCycle}
                      className="px-2.5 py-1 rounded bg-surface/90 text-on-surface font-mono text-mono-sm hover:bg-surface transition-colors"
                    >
                      {speeds[speedIdx]}x
                    </motion.button>
                    <motion.button
                      {...SQUISH_BUTTON}
                      type="button"
                      onClick={handleStepForward}
                      aria-label="Step frame forward"
                      className="w-8 h-8 rounded bg-surface/90 text-on-surface flex items-center justify-center hover:bg-surface transition-colors"
                    >
                      <SkipForward className="w-4 h-4" />
                    </motion.button>
                    <motion.button
                      {...SQUISH_BUTTON}
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Upload local video"
                      className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface/90 text-on-surface font-body text-label-sm hover:bg-surface transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Local MP4
                    </motion.button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onUploadFile(f);
                      }}
                    />
                    <span className="font-mono text-mono-sm text-on-primary tabular-nums ml-1">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>

                  <span className="hidden sm:inline font-mono text-mono-sm text-on-primary truncate max-w-[260px]">
                    {selectedEvent
                      ? `${selectedEvent.timestamp} • ${selectedEvent.event_type}`
                      : activeCase.feedLabel}
                  </span>
                </div>
              </div>

              {/* Elastic Pull-to-Stretch Horizontal Event Scrubber */}
              <div className="p-4 border-t border-outline-variant flex flex-col gap-2 select-none">
                <div className="flex items-center justify-between">
                  <span className="font-body text-label-sm text-on-surface">Event Scrubber</span>
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    {events.length} pins • {selectedEvent ? `${selectedEvent.timestamp} selected` : 'idle'}
                  </span>
                </div>

                <motion.div
                  ref={scrubberRef}
                  style={{ scaleX: stretchX, transformOrigin: scrubOrigin }}
                  onPointerDown={handleScrubPointerDown}
                  onPointerMove={handleScrubPointerMove}
                  onPointerUp={handleScrubPointerUp}
                  onPointerCancel={handleScrubPointerUp}
                  className="relative h-8 flex items-center cursor-pointer touch-none"
                >
                  <div className="w-full h-2 rounded-full bg-surface-container border border-outline-variant overflow-hidden">
                    <motion.div
                      animate={{ width: `${progressPct}%` }}
                      transition={ELASTIC_SPRING}
                      className="h-full bg-accent"
                    />
                  </div>

                  {events.map((ev) => {
                    const k = severityKeyFromValue(ev.severity);
                    const meta = SEVERITY_META[k];
                    const leftPct = Math.max(2, Math.min(98, (ev.seconds / duration) * 100));
                    const isSelected = selectedEvent?.id === ev.id;
                    return (
                      <motion.button
                        key={ev.id}
                        type="button"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: isSelected ? 1.18 : 1, opacity: 1 }}
                        whileHover={{ scale: 1.35 }}
                        whileTap={{ scale: 0.9 }}
                        transition={RUBBER_BAND}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSeekEvent(ev);
                        }}
                        aria-label={`${ev.timestamp} ${meta.label}`}
                        className={`group absolute top-2 w-4 h-4 -ml-2 rounded-full border-2 border-surface shadow-sm ${meta.dotClass} ${
                          isSelected ? 'ring-2 ring-accent' : ''
                        }`}
                        style={{ left: `${leftPct}%` }}
                      >
                        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-6 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-primary text-on-primary font-mono text-mono-sm whitespace-nowrap shadow-md z-10">
                          {ev.timestamp} • {meta.label} ({Math.round((ev.is_real_match || 0.9) * 100)}%)
                        </span>
                      </motion.button>
                    );
                  })}
                </motion.div>
              </div>
            </motion.div>
          )}

          {/* Tabbed Panel: Live Agent Trace | Token Comparison with sliding layoutId pill */}
          <section
            id="trace-panel"
            aria-label="Agent Diagnostics"
            className="bg-surface border border-outline-variant rounded-md p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-2">
              <div className="flex items-center gap-1 p-0.5 rounded bg-surface-container-low border border-outline-variant" role="tablist">
                {[
                  { id: 'trace', label: 'Live Agent Trace' },
                  { id: 'tokens', label: 'Token Comparison' },
                ].map((t) => {
                  const active = diagTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDiagTab(t.id)}
                      className={`relative px-3 py-1 rounded font-body text-label-lg transition-colors ${
                        active ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="diag-active-tab"
                          transition={ELASTIC_SPRING}
                          className="absolute inset-0 rounded bg-surface shadow-sm border border-outline-variant"
                        />
                      )}
                      <span className="relative z-10">{t.label}</span>
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {isStreaming ? 'Streaming…' : 'Gemini Helium • SSE'}
              </span>
            </div>

            {diagTab === 'trace' ? (
              <div className="flex flex-col gap-2 max-h-52 overflow-y-auto overscroll-contain subtle-scroll pr-1">
                {traces.length === 0 ? (
                  <p className="font-body text-body-md text-on-surface-variant py-2">
                    Click <strong>Load Demo</strong> or <strong>Run Investigation</strong> to stream live agent traces.
                  </p>
                ) : (
                  traces.map((tr, idx) => (
                    <motion.div
                      key={`${tr.timestamp}-${idx}`}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={ELASTIC_SPRING}
                      className={`flex items-center justify-between py-1.5 px-2.5 rounded border ${
                        tr.tone === 'accent'
                          ? 'bg-accent-container/50 border-accent/30'
                          : 'bg-surface-container-low border-outline-variant'
                      }`}
                    >
                      <span className="font-body text-body-md text-on-surface">
                        <span
                          className={`font-mono text-mono-sm mr-2 tabular-nums ${
                            tr.tone === 'accent' ? 'text-on-accent-container' : 'text-on-surface-variant'
                          }`}
                        >
                          {tr.timestamp}
                        </span>
                        {tr.text}
                      </span>
                      <span
                        className={`font-mono text-mono-sm shrink-0 ml-2 tabular-nums ${
                          tr.tone === 'accent'
                            ? 'text-on-accent-container'
                            : tr.tone === 'moderate'
                            ? 'text-on-severity-moderate-container'
                            : 'text-on-severity-routine-container'
                        }`}
                      >
                        {tr.tokens} tok
                      </span>
                    </motion.div>
                  ))
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3 py-1">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-body text-label-sm text-on-surface">
                      Agentic Mode (Gemini Helium)
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                      {activeCase.tokensUsed.toLocaleString()} tokens
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: agenticWidthPct / 100 }}
                      transition={ELASTIC_SPRING}
                      style={{ transformOrigin: 'left center' }}
                      className="h-full w-full rounded-full bg-accent"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-body text-label-sm text-on-surface-variant">
                      Static 1 FPS Baseline
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {activeCase.tokensBaseline.toLocaleString()} tokens
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
                    <div className="h-full rounded-full bg-outline" style={{ width: '100%' }} />
                  </div>
                </div>
              </div>
            )}
          </section>
        </section>

        {/* Right (4 cols): Interactive Evidence Case Board */}
        <aside
          id="evidence-board"
          aria-label="Evidence Case Board"
          className="lg:col-span-4 bg-surface border border-outline-variant rounded-md p-4 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Evidence Case Board</h2>
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {filteredEvents.length} events
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-surface-container-low border border-outline-variant focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
              <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter findings..."
                aria-label="Filter findings"
                className="w-full bg-transparent border-0 p-0 text-body-md font-body text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              />
            </div>

            {/* Shared-element sliding liquid severity filter pills */}
            <div
              className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-container border border-outline-variant"
              role="group"
              aria-label="Filter by severity"
            >
              {['all', 'critical', 'moderate', 'routine'].map((sev) => {
                const active = sevFilter === sev;
                return (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSevFilter(sev)}
                    className={`relative px-2.5 py-1 rounded-full font-body text-label-sm capitalize transition-colors ${
                      active ? 'text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="severity-filter-pill"
                        transition={ELASTIC_SPRING}
                        className="absolute inset-0 rounded-full bg-primary shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{sev}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto overscroll-contain subtle-scroll pr-0.5 py-1">
            {filteredEvents.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant text-center py-8">
                {isStreaming ? 'Waiting for events from stream…' : 'No matching events yet.'}
              </p>
            ) : (
              filteredEvents.map((ev) => {
                const k = severityKeyFromValue(ev.severity);
                const meta = SEVERITY_META[k];
                const isSelected = selectedEvent?.id === ev.id;
                const isPinned = pinnedIds.includes(ev.id);
                const matchPct = Math.round((ev.is_real_match || 0.9) * 100);

                return (
                  <motion.article
                    key={ev.id}
                    layout
                    initial={{ opacity: 0, y: 14, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    {...RUBBER_CARD_Y_PROPS}
                    onClick={() => handleSeekEvent(ev)}
                    className={`rounded border bg-surface p-3 cursor-grab active:cursor-grabbing flex flex-col gap-2 ${
                      isSelected
                        ? 'border-accent ring-1 ring-accent shadow-sm'
                        : 'border-outline-variant hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono text-mono-sm text-on-surface px-2 py-0.5 rounded-sm tabular-nums ${
                          isSelected ? 'bg-accent-container' : 'bg-surface-container'
                        }`}
                      >
                        {ev.timestamp}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-body text-label-sm ${meta.bgClass} ${meta.textClass}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                        {meta.label}
                      </span>
                    </div>

                    <p className="font-body text-body-md text-on-surface">{ev.label}</p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2 flex-1">
                        <div className="w-16 h-1.5 rounded-full bg-surface-container overflow-hidden">
                          <div
                            className={`h-full ${meta.barClass}`}
                            style={{ width: `${matchPct}%` }}
                          />
                        </div>
                        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                          {matchPct}% match
                        </span>
                      </div>

                      <motion.button
                        {...SQUISH_BUTTON}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePin(ev.id);
                        }}
                        className={`px-2.5 py-1 rounded font-body text-label-sm transition-colors ${
                          isPinned
                            ? 'bg-primary text-on-primary'
                            : 'border border-outline-variant bg-surface text-on-surface hover:bg-surface-container'
                        }`}
                      >
                        {isPinned ? 'Pinned' : 'Pin'}
                      </motion.button>
                    </div>
                  </motion.article>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
