"use client";

import { useEffect, useMemo, useState } from "react";

import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { tenantPage } from "@/lib/api";
import { humanize, timeAgo } from "@/lib/format";
import { CHANNEL_LABEL } from "@/lib/interactions";
import { isScored, rubricLabel, scoreTone, type Evaluation } from "@/lib/qa";

export default function QaStudioPage() {
  const [rows, setRows] = useState<Evaluation[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    tenantPage<Evaluation>("/interactions/quality?page_size=100")
      .then(setRows)
      .catch(() => setError("Could not load quality reviews. Try again in a moment."))
      .finally(() => setLoading(false));
  }, []);

  // Only final grades count (INS-40a/INS-59); unscored rows sort last and never show a number.
  const scored = useMemo(() => rows.filter(isScored), [rows]);
  const sorted = useMemo(
    () =>
      [...rows].sort((a, b) => (isScored(a) ? a.total_score : Infinity) - (isScored(b) ? b.total_score : Infinity)),
    [rows],
  );
  const average = scored.length ? Math.round(scored.reduce((sum, r) => sum + r.total_score, 0) / scored.length) : null;
  const flagged = scored.filter((r) => r.total_score < 70).length;

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Oversight"
        title="Quality reviews"
        description="Conversations scored against a rubric (identity checks, accuracy, policy, tone). Review the lowest scores first, then coach or fix the agent’s instructions."
      />
      {rows.length ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["Average score", average != null ? String(average) : "—"],
            ["Scored conversations", String(scored.length)],
            ["Need review (<70)", String(flagged)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border bg-card p-4">
              <p className="text-muted-foreground text-xs tracking-wide uppercase">{label}</p>
              <p className="text-2xl font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
      ) : null}
      <ListShell
        rows={sorted}
        loading={loading}
        error={error}
        rowHref={(row) => `/app/supervisor/qa-studio/${row.id}`}
        searchPlaceholder="Search by customer or channel…"
        emptyTitle="No quality reviews yet"
        emptyDescription="Every finished call and chat is graded automatically against the service rubric. Reviews appear here once the first conversation is scored."
        columns={[
          {
            key: "customer",
            header: "Conversation",
            sticky: true,
            searchValue: (row) => `${row.customer_name ?? ""} ${row.channel ?? ""}`,
            cell: (row) => (
              <span>
                {row.customer_name || "Unknown caller"}
                <span className="text-muted-foreground block text-xs">
                  {CHANNEL_LABEL[row.channel ?? ""] ?? humanize(row.channel)} · {timeAgo(row.interaction_started_at ?? row.created_at)}
                </span>
              </span>
            ),
          },
          {
            key: "score",
            header: "Score",
            cell: (row) =>
              isScored(row) ? (
                <span className="inline-flex items-center gap-2">
                  <span className="text-base font-semibold tabular-nums">{row.total_score}</span>
                  <Badge variant="outline" className={scoreTone(row.total_score).className}>{scoreTone(row.total_score).label}</Badge>
                </span>
              ) : (
                <span className="text-muted-foreground" title={row.status === "failed" ? "Grading failed; it will be retried" : undefined}>
                  — <span className="text-xs">Not scored yet</span>
                </span>
              ),
          },
          { key: "rubric", header: "Rubric", cell: (row) => rubricLabel(row.rubric_key) },
          { key: "status", header: "Review", cell: (row) => <StatusBadge status={row.status} /> },
          {
            key: "agent",
            header: "Agent response",
            cell: (row) =>
              row.agent_ack && row.agent_ack !== "none" ? <StatusBadge status={row.agent_ack} /> : <span className="text-muted-foreground">—</span>,
          },
        ]}
      />
    </main>
  );
}
