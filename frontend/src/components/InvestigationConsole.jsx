import React, { useMemo, useRef, useState } from 'react';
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
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const speeds = [1, 1.5, 2, 0.5];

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
        <div
          role="alert"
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
            <button
              type="button"
              onClick={onLoadDemo}
              className="px-3 py-1 rounded bg-primary text-on-primary font-body text-label-sm hover:bg-primary-container transition-colors"
            >
              Load Demo Data
            </button>
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Dismiss error"
              className="p-1 rounded text-on-severity-moderate-container hover:bg-surface/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Top 4-Card KPI Row */}
      <section aria-label="Key Investigation Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="bg-surface border border-outline-variant rounded-md p-4 hover:shadow-sm transition-shadow flex flex-col justify-between gap-1">
          <span className="font-body text-label-sm text-on-surface-variant">Events Detected</span>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {events.length}
          </span>
          <span className="font-body text-body-md text-on-surface-variant">
            {counts.critical} Critical • {counts.moderate} Moderate • {counts.routine} Routine
          </span>
        </article>

        <article className="bg-surface border border-outline-variant rounded-md p-4 hover:shadow-sm transition-shadow flex flex-col justify-between gap-1">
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
        </article>

        <article className="bg-surface border border-outline-variant rounded-md p-4 hover:shadow-sm transition-shadow flex flex-col justify-between gap-1">
          <span className="font-body text-label-sm text-on-surface-variant">Static 1 FPS Baseline</span>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {activeCase.tokensBaseline.toLocaleString()}
          </span>
          <span className="font-body text-body-md text-on-surface-variant">
            Skipped {activeCase.skippedPct}% of footage
          </span>
        </article>

        <article className="bg-surface border border-outline-variant rounded-md p-4 hover:shadow-sm transition-shadow flex flex-col justify-between gap-1">
          <span className="font-body text-label-sm text-on-surface-variant">Peak Confidence</span>
          <span className="font-headline text-headline-lg text-on-surface tabular-nums">
            {events.length > 0 ? `${Math.round(counts.peak * 100)}%` : '—'}
          </span>
          <span className="font-body text-body-md text-on-surface-variant">
            Gemini Decision-2
          </span>
        </article>
      </section>

      {/* Main Split Canvas (8 / 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left (8 cols) */}
        <section className="lg:col-span-8 flex flex-col gap-4">
          {viewMode === '3d' ? (
            /* Live Interactive 3D Timeline View */
            <div className="bg-surface border border-outline-variant rounded-md overflow-hidden">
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
            </div>
          ) : viewMode === 'list' ? (
            /* Dense Forensic List View */
            <div className="bg-surface border border-outline-variant rounded-md overflow-hidden">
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
            </div>
          ) : (
            /* Default Timeline View: Synced Video Player + Horizontal Scrubber */
            <div className="bg-surface border border-outline-variant rounded-md overflow-hidden">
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

                {/* Floating Controls */}
                <div className="absolute inset-x-4 bottom-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePlayToggle}
                      aria-label={isPlaying ? 'Pause video' : 'Play video'}
                      className="w-8 h-8 rounded-full bg-surface text-on-surface flex items-center justify-center hover:bg-surface-container transition-colors"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={handleSpeedCycle}
                      className="px-2.5 py-1 rounded bg-surface/90 text-on-surface font-mono text-mono-sm hover:bg-surface transition-colors"
                    >
                      {speeds[speedIdx]}x
                    </button>
                    <button
                      type="button"
                      onClick={handleStepForward}
                      aria-label="Step frame forward"
                      className="w-8 h-8 rounded bg-surface/90 text-on-surface flex items-center justify-center hover:bg-surface transition-colors"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Upload local video"
                      className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface/90 text-on-surface font-body text-label-sm hover:bg-surface transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Local MP4
                    </button>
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

              {/* Multi-Track Horizontal Event Scrubber */}
              <div className="p-4 border-t border-outline-variant flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-body text-label-sm text-on-surface">Event Scrubber</span>
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    {events.length} pins • {selectedEvent ? `${selectedEvent.timestamp} selected` : 'idle'}
                  </span>
                </div>

                <div
                  className="relative h-8 flex items-center cursor-pointer"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    const secs = Math.floor(pct * duration);
                    setCurrentTime(secs);
                    if (videoRef.current && uploadedVideoUrl) {
                      videoRef.current.currentTime = secs;
                    }
                  }}
                >
                  <div className="w-full h-2 rounded-full bg-surface-container border border-outline-variant overflow-hidden">
                    <div
                      className="h-full bg-accent transition-all duration-150"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  {events.map((ev) => {
                    const k = severityKeyFromValue(ev.severity);
                    const meta = SEVERITY_META[k];
                    const leftPct = Math.max(2, Math.min(98, (ev.seconds / duration) * 100));
                    const isSelected = selectedEvent?.id === ev.id;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSeekEvent(ev);
                        }}
                        aria-label={`${ev.timestamp} ${meta.label}`}
                        className={`group absolute top-2 w-4 h-4 -ml-2 rounded-full border-2 border-surface shadow-sm hover:scale-125 transition-transform ${meta.dotClass} ${
                          isSelected ? 'ring-2 ring-accent scale-110' : ''
                        }`}
                        style={{ left: `${leftPct}%` }}
                      >
                        <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-6 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-primary text-on-primary font-mono text-mono-sm whitespace-nowrap shadow-md z-10">
                          {ev.timestamp} • {meta.label} ({Math.round((ev.is_real_match || 0.9) * 100)}%)
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Tabbed Panel: Live Agent Trace | Token Comparison */}
          <section
            id="trace-panel"
            aria-label="Agent Diagnostics"
            className="bg-surface border border-outline-variant rounded-md p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-2">
              <div className="flex items-center gap-2" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={diagTab === 'trace'}
                  onClick={() => setDiagTab('trace')}
                  className={`px-3 py-1 rounded font-body text-label-lg transition-colors ${
                    diagTab === 'trace'
                      ? 'bg-surface-container text-on-surface'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Live Agent Trace
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={diagTab === 'tokens'}
                  onClick={() => setDiagTab('tokens')}
                  className={`px-3 py-1 rounded font-body text-label-lg transition-colors ${
                    diagTab === 'tokens'
                      ? 'bg-surface-container text-on-surface'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Token Comparison
                </button>
              </div>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {isStreaming ? 'Streaming…' : 'Gemini Helium • SSE'}
              </span>
            </div>

            {diagTab === 'trace' ? (
              <div className="flex flex-col gap-2 max-h-52 overflow-y-auto subtle-scroll pr-1">
                {traces.length === 0 ? (
                  <p className="font-body text-body-md text-on-surface-variant py-2">
                    Click <strong>Load Demo</strong> or <strong>Run Investigation</strong> to stream live agent traces.
                  </p>
                ) : (
                  traces.map((tr, idx) => (
                    <div
                      key={`${tr.timestamp}-${idx}`}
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
                    </div>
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
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-300"
                      style={{ width: `${agenticWidthPct}%` }}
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

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by severity">
              {['all', 'critical', 'moderate', 'routine'].map((sev) => {
                const active = sevFilter === sev;
                return (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSevFilter(sev)}
                    className={`px-2.5 py-1 rounded-full font-body text-label-sm capitalize transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {sev}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto subtle-scroll pr-0.5">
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
                  <article
                    key={ev.id}
                    onClick={() => handleSeekEvent(ev)}
                    className={`rounded border bg-surface p-3 cursor-pointer transition-all flex flex-col gap-2 ${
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

                      <button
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
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
