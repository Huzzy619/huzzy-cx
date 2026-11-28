/** Agent Studio API types (S30/S31). */

export type StudioVersion = {
  id: string;
  version: number;
  status: string;
  config: Record<string, unknown>;
  published_at: string | null;
  updated_at: string | null;
};

export type StudioState = {
  draft: StudioVersion | null;
  live: StudioVersion | null;
  changes_ahead: number;
  draft_hash: string | null;
  live_hash: string | null;
  saved?: boolean | null;
};

export type VersionRow = {
  id: string;
  version: number;
  status: string;
  is_live: boolean;
  published_at: string | null;
  published_by: string | null;
  source_version: number | null;
  suite: { run_id: string; passed: number; total: number; critical_failed: number } | null;
};

export type DiffLine = { op: "add" | "remove" | "same"; text: string };
export type DiffChange = {
  field: string;
  label: string;
  kind: "added" | "removed" | "changed";
  before: unknown;
  after: unknown;
  lines?: DiffLine[];
};
export type DiffResult = {
  from: { id: string; version: number; status: string };
  to: { id: string; version: number; status: string };
  changes: DiffChange[];
};

export type LintItem = {
  key: string;
  section: "core" | "tools";
  severity: "warning";
  message: string;
};

export type Assertions = {
  outcome?: "resolved" | "handoff" | null;
  must_call?: string[];
  must_not_call?: string[];
  idv_state?: "verified" | "not_verified" | null;
  max_turns?: number | null;
  banned_phrases?: string[];
};

export type Scenario = {
  id: string;
  name: string;
  persona: string;
  goal: string;
  opening: string;
  script: string[];
  assertions: Assertions;
  critical: boolean;
  judge_enabled: boolean;
  source: string;
  source_interaction_id: string | null;
  created_at: string;
};

export type TranscriptRow = {
  role: "user" | "assistant" | "tool";
  content?: string;
  name?: string;
  input?: unknown;
  output?: unknown;
};

export type ScenarioResultRow = {
  id: string;
  scenario_id: string | null;
  name: string;
  critical: boolean;
  status: string;
  passed: boolean | null;
  assertions: { key: string; label: string; passed: boolean; detail: string }[];
  judge: { enabled: boolean; passed: boolean | null; reason: string; provenance: "ai" } | null;
  transcript: TranscriptRow[];
  cost_credits: number;
  charged_from: string;
  duration_ms: number | null;
  error: string;
  live_passed: boolean | null | undefined;
};

export type SuiteRunSummary = {
  id: string;
  version: number;
  config_hash: string;
  mode: string;
  status: string;
  total: number;
  completed: number;
  passed: number;
  failed: number;
  critical_failed: number;
  credits_charged: number;
  created_at: string;
};

export type SuiteRunDetail = SuiteRunSummary & {
  allowance_used: number;
  finished_at: string | null;
  baseline_version: string | null;
  results: ScenarioResultRow[];
};

export type SuiteUsage = {
  month: string;
  text_runs_used: number;
  text_allowance: number;
  text_runs_remaining: number;
  text_run_credits: number;
  audio_run_credits: number;
  scenarios: number;
  mode: string;
  next_run: { free_runs: number; paid_runs: number; credits: number };
  balance: number;
  can_afford: boolean;
};

export type GateReason = { code: string; message: string };
export type PublishGate = {
  allowed: boolean;
  scenarios: number;
  requires_all_pass: boolean;
  acknowledgement_word: string;
  accepted_via: "current_run" | "last_passing_run" | "no_suite" | null;
  needs_acknowledgement: boolean;
  run: { id: string; passed: number; failed: number; total: number; critical_failed: number; version: number } | null;
  reasons: GateReason[];
  warnings: GateReason[];
  diff?: DiffChange[];
  usage?: SuiteUsage;
};

export type AgentPerformance = {
  from: string;
  to: string;
  summary: {
    conversations: number;
    finished: number;
    ai_resolved_rate: number | null;
    escalated_rate: number | null;
    abandoned_rate: number | null;
    avg_handle_seconds: number | null;
  };
  versions: { version_id: string; version: number; conversations: number; ai_resolved_rate: number | null; escalated_rate: number | null }[];
  escalation_reasons: { key: string; label: string; count: number; example: string; interaction_ids: string[] }[];
  tools: { tool: string; calls: number; failed: number; error_rate: number | null }[];
  cost_per_conversation: number | null;
  quality_score: number | null;
};

/** Reasons from a 409 publish gate response body, if that is what failed. */
export function gateReasons(body: unknown): GateReason[] {
  if (!body || typeof body !== "object") return [];
  const reasons = (body as { reasons?: unknown }).reasons;
  return Array.isArray(reasons) ? (reasons as GateReason[]) : [];
}

export function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.length ? value.map((item) => (typeof item === "object" ? JSON.stringify(item) : String(item))).join(", ") : "—";
  if (typeof value === "boolean") return value ? "On" : "Off";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function percent(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : `${value}%`;
}
