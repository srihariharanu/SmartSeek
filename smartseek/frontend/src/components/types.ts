export type FindingStatus = "confirmed" | "rejected" | "needs_review";

export type FindingCategory =
  | "near_miss"
  | "collision"
  | "red_light_or_violation"
  | "hazard_pedestrian"
  | "normal"
  | string;

export interface Finding {
  id: string;
  start_sec: number;
  end_sec: number;
  category: FindingCategory;
  description: string;
  severity: number;
  confidence: number;
  status: FindingStatus;
}

export interface TraceEvent {
  type: "processing_call" | "processing_result";
  start_sec?: number;
  end_sec?: number;
  label: string;
}

export interface DoneEvent {
  total_tokens: number;
  checked_segments: Array<[number, number]>;
  no_evidence_found: boolean;
}

export type InvestigationState = "idle" | "running" | "done" | "error";

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function statusLabel(status: FindingStatus): string {
  if (status === "needs_review") return "Needs Human Review";
  return status.charAt(0).toUpperCase() + status.slice(1);
}
