"use client";

import { Images, LoaderCircle } from "lucide-react";
import { RefObject, useState } from "react";
import { Finding, formatTime } from "./types";

interface FrameVerifierProps {
  finding: Finding;
  videoRef: RefObject<HTMLVideoElement | null>;
}

interface CapturedFrame { time: number; src: string; }

function waitForSeek(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const targetTime = Math.min(Math.max(0, time), video.duration || time);
    if (Math.abs(video.currentTime - targetTime) < 0.01) {
      window.requestAnimationFrame(() => resolve());
      return;
    }
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("Frame seek timed out"));
    }, 5000);
    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };
    const onSeeked = () => { cleanup(); resolve(); };
    const onError = () => { cleanup(); reject(new Error("Could not decode frame")); };
    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onError, { once: true });
    video.currentTime = targetTime;
  });
}

export default function FrameVerifier({ finding, videoRef }: FrameVerifierProps) {
  const [frames, setFrames] = useState<CapturedFrame[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const captureFrames = async () => {
    const video = videoRef.current;
    if (!video || !video.src || !Number.isFinite(video.duration)) {
      setError("Load a local MP4 before verifying frames.");
      return;
    }
    setLoading(true);
    setError(null);
    const originalTime = video.currentTime;
    const wasPlaying = !video.paused;
    video.pause();

    try {
      const midpoint = (finding.start_sec + finding.end_sec) / 2;
      const times = [finding.start_sec, midpoint, finding.end_sec].map((time) => Math.min(time, Math.max(0, video.duration - 0.05)));
      const canvas = document.createElement("canvas");
      const maxWidth = 420;
      const scale = Math.min(1, maxWidth / video.videoWidth);
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is unavailable");
      const captured: CapturedFrame[] = [];
      for (const time of times) {
        await waitForSeek(video, time);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        captured.push({ time, src: canvas.toDataURL("image/jpeg", 0.78) });
      }
      setFrames(captured);
    } catch (captureError) {
      setError(captureError instanceof Error ? captureError.message : "Frame capture failed.");
    } finally {
      try { await waitForSeek(video, originalTime); } catch { video.currentTime = originalTime; }
      if (wasPlaying) void video.play();
      setLoading(false);
    }
  };

  return (
    <div className="mt-3">
      <button onClick={captureFrames} disabled={loading} className="flex items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-slate-500 hover:bg-slate-800 disabled:opacity-50">
        {loading ? <LoaderCircle size={13} className="animate-spin" /> : <Images size={13} />}
        {loading ? "Capturing…" : frames.length ? "Refresh Frames" : "Verify Frames"}
      </button>
      {error && <p className="mt-2 text-[11px] text-red-400">{error}</p>}
      {frames.length > 0 && (
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {frames.map((frame, index) => (
            <figure key={`${frame.time}-${index}`} className="overflow-hidden rounded border border-slate-700 bg-black">
              {/* Canvas-generated local data URL; Next Image optimization is not useful here. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={frame.src} alt={`Captured dashcam frame at ${formatTime(frame.time)}`} className="aspect-video w-full object-cover" />
              <figcaption className="px-1 py-0.5 text-center font-mono text-[9px] text-slate-500">{formatTime(frame.time)}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
