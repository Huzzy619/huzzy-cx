export type Evidence = {
  dimension: string;
  turn?: number;
  start_ms: number | null;
  end_ms: number | null;
  note: string;
};

export type ReviewerNote = {
  author_user_id: string;
  author_name: string;
  body: string;
  created_at: string;
};

export type Evaluation = {
  id: string;
  interaction_id: string;
  rubric_key: string;
  /** null until the conversation has a final grade (INS-40a). */
  total_score: number | null;
  score_breakdown?: Record<string, number>;
  status: string;
  created_at?: string;
  graded_at?: string | null;
  channel?: string;
  customer_name?: string;
  interaction_started_at?: string | null;
  evidence?: Evidence[];
  failure_reason?: string;
  reviewer_notes?: ReviewerNote[];
  agent_ack?: "none" | "acknowledged" | "disputed";
  dispute_note?: string;
  acked_at?: string | null;
  can_acknowledge?: boolean;
};

/** Only final grades carry a score; everything else shows "Not scored yet". */
export function isScored(row: Evaluation): row is Evaluation & { total_score: number } {
  return row.status === "final" && typeof row.total_score === "number";
}

export const DIMENSION_MAX = 20;

export function scoreTone(score: number) {
  if (score >= 85) return { label: "Strong", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" };
  if (score >= 70) return { label: "OK", className: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/40" };
  return { label: "Needs review", className: "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30" };
}

export function rubricLabel(key: string) {
  return key.replace(/[-_]v?\d+$/i, "").replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase()) + " quality";
}
