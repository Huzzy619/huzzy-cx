"use client";

import { useEffect, useMemo, useState } from "react";

import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { tenantPage } from "@/lib/api";
import { humanize, timeAgo } from "@/lib/format";
import { CHANNEL_LABEL } from "@/lib/interactions";
import { rubricLabel, scoreTone, type Evaluation } from "@/lib/qa";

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

  // Lowest scores first: that's where a reviewer should look.
  const sorted = useMemo(() => [...rows].sort((a, b) => a.total_score - b.total_score), [rows]);
  const average = rows.length ? Math.round(rows.reduce((sum, r) => sum + r.total_score, 0) / rows.length) : null;
  const flagged = rows.filter((r) => r.total_score < 70).length;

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
            ["Scored conversations", String(rows.length)],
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
        emptyDescription="Automatic grading isn’t available yet, so calls and chats aren’t scored. Reviews appear here once they are recorded."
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
            cell: (row) => (
              <span className="inline-flex items-center gap-2">
                <span className="text-base font-semibold tabular-nums">{row.total_score}</span>
                <Badge variant="outline" className={scoreTone(row.total_score).className}>{scoreTone(row.total_score).label}</Badge>
              </span>
            ),
          },
          { key: "rubric", header: "Rubric", cell: (row) => rubricLabel(row.rubric_key) },
          { key: "status", header: "Review", cell: (row) => <StatusBadge status={row.status} /> },
        ]}
      />
    </main>
  );
}
