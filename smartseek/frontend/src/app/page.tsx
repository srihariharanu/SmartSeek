"use client";

import { FileVideo2, Search } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import FindingsPanel from "@/components/FindingsPanel";
import TimelinePlayer from "@/components/TimelinePlayer";
import { DoneEvent, Finding, InvestigationState, TraceEvent } from "@/components/types";

const DEFAULT_QUERY = "Find any near-miss, collision, red-light violation, or pedestrian hazard";
const API_URL = "http://127.0.0.1:8000/api/investigate";


export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [videoFile, setVideoFile] = useState<File>();
  const [converting, setConverting] = useState(false);
  const previewRef = useRef<AbortController | null>(null);
  const convert = async (file: File) => {
    const controller = new AbortController();
    previewRef.current = controller;
    setConverting(true);
    setError(null);
    try {
      const response = await fetch("http://127.0.0.1:8000/api/preview", {
        method: "POST", body: file, signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      if (!controller.signal.aborted) setVideoUrl(URL.createObjectURL(blob));
    } catch {
      if (!controller.signal.aborted) setError("Preview failed. Try opening the app in Edge.");
    } finally {
      if (!controller.signal.aborted) setConverting(false);
    }
  };
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState(0);
  const [query, setQuery] = useState(DEFAULT_QUERY);


  const [traces, setTraces] = useState<TraceEvent[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [done, setDone] = useState<DoneEvent | null>(null);
  const [state, setState] = useState<InvestigationState>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => {
    abortRef.current?.abort();
    if (videoUrl) URL.revokeObjectURL(videoUrl);
  }, [videoUrl]);

  const selectVideo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    previewRef.current?.abort();
    setConverting(false);
    setError(null);
    setVideoFile(file);
    setFindings([]);
    setTraces([]);
    setDone(null);
    setState("idle");
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (document.createElement("video").canPlayType('video/mp4; codecs="avc1.42E01E"')) {
      setVideoUrl(URL.createObjectURL(file));
    } else {
      setVideoUrl(null);
      void convert(file);
    }
    setFileName(file.name);
    setVideoDuration(0);
  };

  const resetRun = () => {
    abortRef.current?.abort();
    setTraces([]);
    setFindings([]);
    setDone(null);
    setError(null);
    setState("running");
  };

  const dispatchSseEvent = (eventName: string, data: string) => {
    const parsed: unknown = JSON.parse(data);
    if (eventName === "error") throw new Error((parsed as {message:string}).message);
    if (eventName === "trace") setTraces((current) => [...current, parsed as TraceEvent]);
    else if (eventName === "finding") setFindings((current) => [...current, parsed as Finding]);
    else if (eventName === "done") { setDone(parsed as DoneEvent); setState("done"); }
  };

  const runBackend = async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    const params = new URLSearchParams({ query, duration: String(videoDuration) });
    const response = await fetch(API_URL + "?" + params, {
      method: "POST",
      headers: { "Content-Type": "video/mp4" },
      body: videoFile,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(await response.text());

    if (!response.body) throw new Error("Backend did not return a stream");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let receivedDone = false;
    const processBlock = (block: string) => {
      let eventName = "message";
      const dataLines: string[] = [];
      for (const line of block.split(/\r?\n/)) {
        if (line.startsWith("event:")) eventName = line.slice(6).trim();
        else if (line.startsWith("data:")) dataLines.push(line.slice(5).trimStart());
      }
      if (dataLines.length) {
        dispatchSseEvent(eventName, dataLines.join("\n"));
        if (eventName === "done") receivedDone = true;
      }
    };
    while (true) {
      const { value, done: streamDone } = await reader.read();
      buffer += decoder.decode(value, { stream: !streamDone });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? "";
      blocks.forEach(processBlock);
      if (streamDone) break;
    }
    if (buffer.trim()) processBlock(buffer);
    if (!receivedDone) throw new Error("Incomplete Gemini response");
  };

  const investigate = async () => {
    if (!videoFile || !videoDuration || state === "running") return;
    resetRun();

    try {
      await runBackend();

    } catch (requestError) {
      if ((requestError as Error).name === "AbortError") return;
      setError(requestError instanceof Error ? requestError.message : "Investigation failed");
      setState("error");
    }
  };

  return (
    <main className="min-h-screen bg-ink">
      <header className="border-b border-line bg-white px-4 py-4 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-4 xl:flex-row xl:items-center">
          <div className="flex min-w-fit items-center gap-3">
            <BrandLogo size={38} />
            <div><h1 className="text-lg font-semibold tracking-tight">SmartSeek</h1><p className="text-[11px] text-slate-500">Investigation Console</p></div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-3 md:flex-row xl:ml-5">
            <label className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-800 hover:border-slate-500 md:max-w-56">
              <FileVideo2 size={15} className="shrink-0 text-slate-500" />
              <span className="truncate">{fileName ?? "Choose local MP4"}</span>
              <input id="review-file" type="file" disabled={state === "running"} accept="video/mp4" onChange={selectVideo} className="sr-only" />
            </label>
            <div className="flex min-w-0 flex-1 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 focus-within:border-indigo-500/70">
              <Search size={15} className="ml-3 mt-2.5 shrink-0 text-slate-500" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void investigate(); }} placeholder={DEFAULT_QUERY} className="min-w-0 flex-1 bg-transparent px-3 py-2 text-xs text-gray-800 outline-none placeholder:text-slate-600" />
              <button onClick={() => void investigate()} disabled={!videoDuration || state === "running" || !query.trim()} className="m-1 rounded-md bg-indigo-600 text-white px-4 py-1.5 text-xs font-semibold hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{state === "running" ? "Investigating…" : "Investigate"}</button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 xl:justify-end">
            {videoFile && <button disabled={converting || state === "running"} onClick={() => void convert(videoFile)} className="text-xs text-indigo-600">{converting ? "Preparing preview…" : "Fix playback"}</button>}
            <span className="text-xs text-slate-600">Investigate sends your MP4 to Gemini</span>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1600px] grid-cols-2 gap-4 px-4 pt-5 sm:px-6 lg:grid-cols-4">
        {[
          ["Events Detected", findings.length, `${findings.filter(f => f.status === "confirmed").length} confirmed`],
          ["Tokens Used", done?.total_tokens.toLocaleString() ?? "—", "Gemini 2.5 Flash"],
          ["Video Duration", new Date((videoDuration || 0) * 1000).toISOString().slice(11, 19), "Local MP4"],
          ["Needs Review", findings.filter(f => f.status === "needs_review").length, "Gemini Decision 2"],
        ].map(([label, value, detail]) => (
          <article key={label} className="flex flex-col gap-1 rounded-md border border-line bg-white p-4 hover:shadow-sm">
            <span className="text-xs font-medium text-gray-500">{label}</span>
            <strong className="text-2xl tracking-tight tabular-nums">{value}</strong>
            <span className="text-xs text-gray-500">{detail}</span>
          </article>
        ))}
      </section>
      <div className="mx-auto grid max-w-[1600px] gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_390px]">
        <TimelinePlayer videoRef={videoRef} videoUrl={videoUrl} findings={findings} checkedSegments={done?.checked_segments ?? traces.filter((trace) => trace.start_sec !== undefined && trace.end_sec !== undefined).map((trace) => [trace.start_sec!, trace.end_sec!] as [number, number])} onDurationChange={setVideoDuration} />
        <FindingsPanel videoRef={videoRef} traces={traces} findings={findings} state={state} done={done} />
      </div>
      {error && <div className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-lg border border-red-500/30 bg-red-950/95 px-4 py-3 text-xs text-red-200 shadow-xl">{error}</div>}
    </main>
  );
}
