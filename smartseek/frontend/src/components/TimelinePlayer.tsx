"use client";

import { Pause, Play, SkipBack, SkipForward, VideoOff } from "lucide-react";
import { RefObject, useEffect, useMemo, useState } from "react";
import { Finding, formatTime } from "./types";

interface TimelinePlayerProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  videoUrl: string | null;
  findings: Finding[];
  checkedSegments: Array<[number, number]>;
  onDurationChange: (duration: number) => void;
}

export default function TimelinePlayer({
  videoRef,
  videoUrl,
  findings,
  checkedSegments,
  onDurationChange,
}: TimelinePlayerProps) {
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);

  const timelineDuration = useMemo(() => {
    const maxEvidence = Math.max(0, ...findings.map((f) => f.end_sec), ...checkedSegments.map((s) => s[1]));
    return duration || maxEvidence || 1;
  }, [duration, findings, checkedSegments]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  };

  const seek = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(seconds, video.duration || timelineDuration));
  };

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "BUTTON", "SELECT"].includes(target.tagName)) return;
      const key = event.key.toLowerCase();
      if (event.code === "Space") {
        event.preventDefault();
        togglePlayback();
      } else if (key === "j") seek((videoRef.current?.currentTime ?? 0) - 5);
      else if (key === "k") videoRef.current?.pause();
      else if (key === "l") seek((videoRef.current?.currentTime ?? 0) + 5);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  const markerClass = (finding: Finding) => {
    if (finding.status === "rejected") return "bg-slate-500 opacity-60";
    if (finding.status === "needs_review") return "hatched-amber border border-amber-400";
    if (finding.severity >= 0.8) return "bg-red-500";
    if (finding.severity >= 0.55) return "bg-amber-400";
    return "bg-emerald-400";
  };

  return (
    <section className="min-w-0 rounded-md border border-line bg-panel shadow-sm">
      <div className="relative aspect-video overflow-hidden rounded-t-md bg-black">
        {videoUrl ? (
          <video
            ref={videoRef}
            src={videoUrl}
            controls
            className="h-full w-full"
            onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
            onLoadedMetadata={(event) => {
              const nextDuration = event.currentTarget.duration;
              setDuration(nextDuration);
              onDurationChange(nextDuration);
            }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 text-white">
            <VideoOff size={36} strokeWidth={1.5} className="text-indigo-200" />
            <p className="text-xl font-semibold tracking-tight">Select footage to review</p>
            <label htmlFor="review-file" className="cursor-pointer rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-indigo-800 shadow-md hover:bg-indigo-50">Choose local MP4</label>
          </div>
        )}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <button aria-label="Back 5 seconds" onClick={() => seek(currentTime - 5)} disabled={!videoUrl} className="rounded-md p-2 text-gray-800 hover:bg-indigo-50 disabled:opacity-30">
            <SkipBack size={17} />
          </button>
          <button aria-label={playing ? "Pause" : "Play"} onClick={togglePlayback} disabled={!videoUrl} className="rounded-full bg-slate-100 p-2.5 text-slate-950 hover:bg-white disabled:opacity-30">
            {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
          </button>
          <button aria-label="Forward 5 seconds" onClick={() => seek(currentTime + 5)} disabled={!videoUrl} className="rounded-md p-2 text-gray-800 hover:bg-indigo-50 disabled:opacity-30">
            <SkipForward size={17} />
          </button>
          <span className="ml-2 font-mono text-xs text-gray-800">{formatTime(currentTime)} / {formatTime(duration)}</span>
          <span className="ml-auto hidden text-[11px] text-slate-600 sm:block">J / K / L · Space</span>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            <span>Evidence timeline</span>
            <span>Coverage + findings</span>
          </div>
          <div className="relative h-12 overflow-hidden rounded-lg border border-gray-200 bg-[#090d12]">
            <div className="absolute inset-x-0 top-0 h-5 border-b border-gray-200/80">
              {checkedSegments.map(([start, end], index) => (
                <div
                  key={`${start}-${end}-${index}`}
                  title={`Inspected ${formatTime(start)} – ${formatTime(end)}`}
                  className="absolute top-0 h-full bg-indigo-400/20"
                  style={{ left: `${(start / timelineDuration) * 100}%`, width: `${Math.max(0.6, ((end - start) / timelineDuration) * 100)}%` }}
                />
              ))}
            </div>
            <div className="absolute inset-x-0 bottom-0 h-7">
              {findings.map((finding) => (
                <button
                  key={finding.id}
                  aria-label={`Seek to ${finding.description}`}
                  title={`${finding.description} · ${formatTime(finding.start_sec)}`}
                  onClick={() => seek(finding.start_sec)}
                  className={`absolute bottom-1 top-1 min-w-[5px] rounded-sm transition-transform hover:scale-y-125 ${markerClass(finding)} ${finding.status === "rejected" ? "after:absolute after:left-0 after:right-0 after:top-1/2 after:h-px after:bg-gray-50" : ""}`}
                  style={{ left: `${(finding.start_sec / timelineDuration) * 100}%`, width: `${Math.max(0.8, ((finding.end_sec - finding.start_sec) / timelineDuration) * 100)}%` }}
                />
              ))}
            </div>
            <div className="pointer-events-none absolute inset-y-0 w-px bg-white/80" style={{ left: `${(currentTime / timelineDuration) * 100}%` }} />
            <input
              aria-label="Video timeline"
              type="range"
              min={0}
              max={timelineDuration}
              step={0.05}
              value={Math.min(currentTime, timelineDuration)}
              onChange={(event) => seek(Number(event.target.value))}
              disabled={!videoUrl}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500">
            <span><i className="mr-1 inline-block h-2 w-3 rounded-sm bg-indigo-400/20" />Inspected</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-emerald-400" />Confirmed</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-slate-500" />Rejected</span>
            <span><i className="hatched-amber mr-1 inline-block h-2 w-2 rounded-sm border border-amber-400" />Review</span>
          </div>
        </div>
      </div>
    </section>
  );
}
