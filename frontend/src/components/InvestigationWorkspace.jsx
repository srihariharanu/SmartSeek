import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Film,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import SpatialTimeline3D from './SpatialTimeline3D.jsx';
import { QUICK_PROMPTS, SEVERITY_META, formatTime } from '../data/cases.js';

export default function InvestigationWorkspace({
  activeCase,
  selectedEvent,
  onSelectEvent,
  currentTime,
  setCurrentTime,
  onUploadFile,
  uploadedVideoUrl,
  uploadedFileName,
}) {
  const [prompt, setPrompt] = useState(activeCase.defaultPrompt);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanProgress, setScanProgress] = useState(null);
  const [statusLog, setStatusLog] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [dragActive, setDragActive] = useState(false);
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const scanTimerRef = useRef(null);

  useEffect(() => {
    setPrompt(activeCase.defaultPrompt);
    setStatusLog([]);
    setScanProgress(null);
    setIsAnalyzing(false);
    setIsPlaying(false);
    setFilterSeverity('all');
  }, [activeCase.id, activeCase.defaultPrompt]);

  // Keep simulated playback advancing smoothly when no real <video> is loaded
  useEffect(() => {
    if (!isPlaying || uploadedVideoUrl) return undefined;
    const id = setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 0.25 >= activeCase.duration) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 0.25;
      });
    }, 250);
    return () => clearInterval(id);
  }, [isPlaying, uploadedVideoUrl, activeCase.duration, setCurrentTime]);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) clearInterval(scanTimerRef.current);
    };
  }, []);

  const handleSeek = (seconds) => {
    const clamped = Math.max(0, Math.min(activeCase.duration, seconds));
    setCurrentTime(clamped);
    if (videoRef.current && uploadedVideoUrl) {
      videoRef.current.currentTime = clamped;
    }
  };

  const handleEventClick = (ev) => {
    onSelectEvent(ev);
    handleSeek(ev.start);
  };

  const handleRunAnalysis = (e) => {
    e?.preventDefault();
    if (!prompt.trim() || isAnalyzing) return;

    setIsAnalyzing(true);
    setScanProgress(0);
    setStatusLog([
      { step: 'upload', text: 'Streaming video reference to Gemini Helium…' },
    ]);

    let progress = 0;
    const stages = [
      { at: 0.22, step: 'coarse', text: `Coarse scan skipped ${activeCase.framesSkippedPct}% low-entropy frames.` },
      { at: 0.55, step: 'zoom', text: `processing_call → Zooming into ${activeCase.events.length} candidate windows.` },
      { at: 0.82, step: 'decision', text: 'Decision-2 verified severity scores & evidence spans.' },
      { at: 1.0, step: 'done', text: `Complete — ${activeCase.savingsPct}% fewer tokens than linear decoding.` },
    ];
    const fired = new Set();

    if (scanTimerRef.current) clearInterval(scanTimerRef.current);
    scanTimerRef.current = setInterval(() => {
      progress = Math.min(1, progress + 0.04);
      setScanProgress(progress);

      stages.forEach((st) => {
        if (progress >= st.at && !fired.has(st.step)) {
          fired.add(st.step);
          setStatusLog((prev) => [...prev, { step: st.step, text: st.text }]);
        }
      });

      if (progress >= 1) {
        clearInterval(scanTimerRef.current);
        setIsAnalyzing(false);
        const topEvent =
          activeCase.events.find((ev) => ev.severity === 'critical') ||
          activeCase.events[0];
        if (topEvent) {
          onSelectEvent(topEvent);
          handleSeek(topEvent.start);
        }
      }
    }, 100);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('video/')) {
      onUploadFile(file);
    }
  };

  const filteredEvents =
    filterSeverity === 'all'
      ? activeCase.events
      : activeCase.events.filter((ev) => ev.severity === filterSeverity);

  return (
    <section id="workspace" className="py-16 sm:py-24 px-4 sm:px-6">
      <div className="mx-auto max-w-6xl">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.09em] uppercase text-slate-400">
              <Cpu className="w-3.5 h-3.5" />
              Interactive Investigation Workspace
            </span>
            <h2 className="mt-2 text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0F172A]">
              Ask once. Inspect in 3D.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploadedFileName ? 'Replace Video' : 'Load Local Video'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(file);
              }}
            />
          </div>
        </div>

        {/* Prompt Bar */}
        <form
          onSubmit={handleRunAnalysis}
          className="glass-card-lg rounded-3xl p-3 sm:p-4 mb-6"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex-1 flex items-center gap-3 px-3 py-1.5">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe what Gemini should investigate in this footage..."
                className="w-full bg-transparent text-sm sm:text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0F172A] hover:bg-slate-800 disabled:opacity-70 text-white text-sm font-medium px-6 py-2.5 shadow-sm transition-all shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Scanning…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Run Agentic Scan
                </>
              )}
            </button>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-200/70 flex flex-wrap items-center gap-2 px-1">
            <span className="text-[11px] font-medium text-slate-400 mr-1">Try:</span>
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setPrompt(q)}
                className="text-[11px] font-medium px-3 py-1 rounded-full bg-slate-100/90 hover:bg-slate-200/80 text-slate-600 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </form>

        {/* Main Split Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7 cols: Video Player / Dropzone + Interactive 3D Stage */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* Video Preview / Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`glass-card-lg rounded-3xl p-4 transition-all ${
                dragActive ? 'ring-2 ring-sky-400 border-sky-300' : ''
              }`}
            >
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 flex items-center justify-center">
                {uploadedVideoUrl ? (
                  <video
                    ref={videoRef}
                    src={uploadedVideoUrl}
                    controls
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <>
                    {/* Crisp studio surveillance frame simulation */}
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950" />
                    <div
                      className="absolute inset-0 opacity-[0.14]"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
                        backgroundSize: '36px 36px',
                      }}
                    />

                    <div className="relative z-10 text-center px-6">
                      <div className="mx-auto w-12 h-12 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center text-white mb-3">
                        <Film className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-semibold text-white">{activeCase.title}</p>
                      <p className="text-xs text-slate-300 mt-1">
                        {activeCase.resolution} &bull; Drop an <code className="text-sky-300">.mp4</code> here to preview local footage
                      </p>
                      {selectedEvent && (
                        <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs text-white">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{
                              backgroundColor:
                                SEVERITY_META[selectedEvent.severity]?.color || '#22C55E',
                            }}
                          />
                          <span>
                            {selectedEvent.title} ({formatTime(selectedEvent.start)}–
                            {formatTime(selectedEvent.end)})
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Top HUD pills */}
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/10 text-[10px] font-semibold tracking-wider text-white">
                        {activeCase.cameraLabel}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/10 text-[10px] font-medium text-emerald-300 flex items-center gap-1.5">
                      <Eye className="w-3 h-3" />
                      {activeCase.framesSkippedPct}% frames skipped
                    </div>
                  </>
                )}
              </div>

              {/* Scrubber bar & transport controls */}
              <div className="mt-3.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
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
                  }}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-9 h-9 rounded-full bg-[#0F172A] hover:bg-slate-800 text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    handleSeek(0);
                  }}
                  aria-label="Reset playhead"
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <span className="text-xs font-medium text-slate-600 tabular-nums w-10">
                  {formatTime(currentTime)}
                </span>

                {/* Semantic multi-band timeline scrubber */}
                <div
                  className="relative flex-1 h-2.5 rounded-full bg-slate-200/80 cursor-pointer overflow-hidden"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = (e.clientX - rect.left) / rect.width;
                    handleSeek(pct * activeCase.duration);
                  }}
                >
                  {activeCase.events.map((ev) => {
                    const left = (ev.start / activeCase.duration) * 100;
                    const width = Math.max(2, ((ev.end - ev.start) / activeCase.duration) * 100);
                    return (
                      <span
                        key={ev.id}
                        className="absolute top-0 bottom-0 rounded-full opacity-85"
                        style={{
                          left: `${left}%`,
                          width: `${width}%`,
                          backgroundColor: SEVERITY_META[ev.severity]?.color || '#22C55E',
                        }}
                      />
                    );
                  })}
                  <span
                    className="absolute top-0 bottom-0 w-1 bg-[#0F172A] rounded-full"
                    style={{
                      left: `${Math.min(99, (currentTime / activeCase.duration) * 100)}%`,
                    }}
                  />
                </div>

                <span className="text-xs font-medium text-slate-400 tabular-nums w-10 text-right">
                  {formatTime(activeCase.duration)}
                </span>
              </div>
            </div>

            {/* Interactive 3D Workspace Timeline */}
            <div className="glass-card-lg rounded-3xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200/70 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full prismatic-bg" />
                  <span className="text-xs font-semibold text-slate-900">
                    3D Spatial Evidence Ribbon
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">
                  Scroll to zoom &bull; Click nodes to inspect
                </span>
              </div>
              <div className="h-[300px] sm:h-[330px]">
                <SpatialTimeline3D
                  activeCase={activeCase}
                  selectedEventId={selectedEvent?.id}
                  onSelectEvent={handleEventClick}
                  currentTime={currentTime}
                  scanProgress={scanProgress}
                />
              </div>
            </div>
          </div>

          {/* Right 5 cols: Agent Trace + Severity Filter + Event Inspector */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Efficiency Metrics Trio */}
            <div className="grid grid-cols-3 gap-3">
              <div className="glass-card rounded-2xl p-3.5 text-center">
                <p className="text-xl font-bold tracking-tight text-[#0F172A] tabular-nums">
                  {activeCase.savingsPct}%
                </p>
                <p className="text-[11px] font-medium text-slate-500 mt-0.5">Tokens Saved</p>
              </div>
              <div className="glass-card rounded-2xl p-3.5 text-center">
                <p className="text-xl font-bold tracking-tight text-[#0F172A] tabular-nums">
                  {activeCase.framesSkippedPct}%
                </p>
                <p className="text-[11px] font-medium text-slate-500 mt-0.5">Skipped</p>
              </div>
              <div className="glass-card rounded-2xl p-3.5 text-center">
                <p className="text-xl font-bold tracking-tight text-[#0F172A] tabular-nums">
                  {activeCase.events.length}
                </p>
                <p className="text-[11px] font-medium text-slate-500 mt-0.5">Moments</p>
              </div>
            </div>

            {/* Live Agentic Scan Trace (shown during or after running analysis) */}
            {statusLog.length > 0 && (
              <div className="glass-card rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Agentic Execution Trace
                  </span>
                  {isAnalyzing && (
                    <span className="text-[11px] font-medium text-sky-600 tabular-nums">
                      {Math.round((scanProgress || 0) * 100)}%
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  {statusLog.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                          item.step === 'done' ? 'text-emerald-500' : 'text-sky-500'
                        }`}
                      />
                      <span>{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mapped Events List */}
            <div className="glass-card-lg rounded-3xl p-4 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  Detected Events
                </h3>
                <div className="flex items-center gap-1">
                  {['all', 'critical', 'moderate', 'routine'].map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setFilterSeverity(sev)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold capitalize transition-colors ${
                        filterSeverity === sev
                          ? 'bg-[#0F172A] text-white'
                          : 'bg-slate-100 text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 max-h-[420px] overflow-y-auto subtle-scroll pr-1">
                {filteredEvents.map((ev) => {
                  const meta = SEVERITY_META[ev.severity] || SEVERITY_META.routine;
                  const active = selectedEvent?.id === ev.id;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => handleEventClick(ev)}
                      className={`w-full text-left rounded-2xl p-3.5 border transition-all ${
                        active
                          ? 'bg-white border-slate-900/20 shadow-glass ring-1 ring-slate-900/10'
                          : 'bg-white/60 hover:bg-white border-slate-200/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dot}`} />
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {ev.title}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${meta.bg} ${meta.text} ${meta.border}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                        {ev.description}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-400">
                        <span className="inline-flex items-center gap-1 tabular-nums text-slate-600">
                          <Clock className="w-3 h-3" />
                          {formatTime(ev.start)} – {formatTime(ev.end)}
                        </span>
                        <span>{Math.round(ev.confidence * 100)}% conf</span>
                        <span className="ml-auto text-slate-500">{ev.agentAction}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
