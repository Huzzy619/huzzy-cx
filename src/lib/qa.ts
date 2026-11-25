export type Evaluation = {
  id: string;
  interaction_id: string;
  rubric_key: string;
  total_score: number;
  score_breakdown?: Record<string, number>;
  status: string;
  created_at?: string;
  channel?: string;
  customer_name?: string;
  interaction_started_at?: string | null;
};

/** The backend currently writes a placeholder "stub" rubric until automatic grading ships. */
export const isPlaceholderScore = (row: Pick<Evaluation, "rubric_key">) => row.rubric_key === "stub";

export function scoreTone(score: number) {
  if (score >= 85) return { label: "Strong", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" };
  if (score >= 70) return { label: "OK", className: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/40" };
  return { label: "Needs review", className: "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30" };
}

export function rubricLabel(key: string) {
  if (key === "stub") return "Not scored yet";
  return key.replace(/[-_]v?\d+$/i, "").replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase()) + " quality";
}
