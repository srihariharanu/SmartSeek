"use client";

import { AlertTriangle, CheckCircle2, CircleSlash2, LoaderCircle, SearchX, TerminalSquare } from "lucide-react";
import { RefObject, useEffect, useRef } from "react";
import FrameVerifier from "./FrameVerifier";
import { DoneEvent, Finding, InvestigationState, TraceEvent, formatTime, statusLabel } from "./types";

interface FindingsPanelProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  traces: TraceEvent[];
  findings: Finding[];
  state: InvestigationState;
  done: DoneEvent | null;
}

const categoryStyle: Record<string, string> = {
  near_miss: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  collision: "border-red-500/30 bg-red-500/10 text-red-300",
  red_light_or_violation: "border-orange-500/30 bg-orange-500/10 text-orange-300",
  hazard_pedestrian: "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300",
  normal: "border-slate-600 bg-slate-800 text-slate-400",
};

export default function FindingsPanel({ videoRef, traces, findings, state, done }: FindingsPanelProps) {
  const traceEndRef = useRef<HTMLDivElement>(null);
  const visibleFindings = findings.filter((finding) => finding.status !== "rejected");
  const noEvidence = state === "done" && (done?.no_evidence_found || visibleFindings.length === 0);

  useEffect(() => { traceEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [traces]);

  const seek = (seconds: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = seconds;
    videoRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const inspectedDuration = done?.checked_segments.reduce((total, [start, end]) => total + Math.max(0, end - start), 0) ?? 0;

  return (
    <aside className="flex min-h-0 flex-col gap-4">
      <section className="rounded-xl border border-line bg-panel">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <TerminalSquare size={15} className="text-cyan-400" />
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">Live Look-Ahead Trace</h2>
          {state === "running" && <LoaderCircle size={13} className="ml-auto animate-spin text-cyan-400" />}
        </div>
        <div className="thin-scrollbar h-36 overflow-y-auto p-3 font-mono text-[10px] leading-5">
          {traces.length === 0 ? (
            <p className="text-slate-600">Trace events will appear during investigation.</p>
          ) : traces.map((trace, index) => (
            <div key={`${trace.label}-${index}`} className="flex gap-2 border-l border-slate-800 pl-2">
              <span className={trace.type === "processing_call" ? "text-cyan-400" : "text-emerald-400"}>{trace.type === "processing_call" ? "CALL" : "RESULT"}</span>
              <span className="text-slate-400">{trace.label}</span>
              {trace.start_sec !== undefined && <span className="ml-auto shrink-0 text-slate-600">{formatTime(trace.start_sec)}{trace.end_sec !== undefined ? `–${formatTime(trace.end_sec)}` : ""}</span>}
            </div>
          ))}
          <div ref={traceEndRef} />
        </div>
      </section>

      <section className="min-h-0 rounded-xl border border-line bg-panel">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">Findings</h2>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">{findings.length}</span>
        </div>
        <div className="thin-scrollbar max-h-[calc(100vh-22rem)] min-h-64 space-y-3 overflow-y-auto p-3">
          {noEvidence && (
            <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-5 text-center">
              <SearchX className="mx-auto text-slate-500" size={25} />
              <h3 className="mt-3 text-sm font-semibold text-slate-200">No evidence found</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Inspected {formatTime(inspectedDuration)} across {done?.checked_segments.length ?? 0} segment{done?.checked_segments.length === 1 ? "" : "s"}. No matching incident remained after verification.
              </p>
            </div>
          )}
          {!noEvidence && findings.length === 0 && (
            <div className="py-12 text-center text-xs text-slate-600">{state === "running" ? "Scanning for evidence…" : "Run an investigation to find moments."}</div>
          )}
          {findings.map((finding) => (
            <article key={finding.id} className={`rounded-lg border p-3 ${finding.status === "rejected" ? "border-slate-800 bg-slate-950/30 opacity-65" : "border-slate-700/80 bg-slate-900/60"}`}>
              <div className="flex items-start justify-between gap-2">
                <button onClick={() => seek(finding.start_sec)} className={`font-mono text-xs font-semibold text-cyan-300 hover:text-cyan-200 ${finding.status === "rejected" ? "line-through" : ""}`}>
                  {formatTime(finding.start_sec)} – {formatTime(finding.end_sec)}
                </button>
                <span className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${categoryStyle[finding.category] ?? categoryStyle.normal}`}>{finding.category}</span>
              </div>
              <p className={`mt-2 text-xs leading-5 text-slate-300 ${finding.status === "rejected" ? "line-through decoration-slate-500" : ""}`}>{finding.description}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[10px] text-slate-500">Severity</span>
                <div className="h-1 w-16 overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-amber-400" style={{ width: `${Math.max(0, Math.min(1, finding.severity)) * 100}%` }} /></div>
                <span className="font-mono text-[10px] text-slate-400">{finding.severity.toFixed(2)}</span>
              </div>
              <div className="mt-3 flex items-center gap-1.5">
                <span className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-medium ${finding.status === "confirmed" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : finding.status === "rejected" ? "border-slate-700 bg-slate-800/70 text-slate-400" : "hatched-amber border-amber-500/50 text-amber-200"}`}>
                  {finding.status === "confirmed" ? <CheckCircle2 size={11} /> : finding.status === "rejected" ? <CircleSlash2 size={11} /> : <AlertTriangle size={11} />}
                  {statusLabel(finding.status)}
                </span>
                <span className="ml-auto text-[9px] text-slate-600">confidence {Math.round(finding.confidence * 100)}%</span>
              </div>
              <FrameVerifier finding={finding} videoRef={videoRef} />
            </article>
          ))}
        </div>
      </section>
    </aside>
  );
}
