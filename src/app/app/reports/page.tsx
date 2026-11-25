"use client";

import { useEffect, useMemo, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { tenantApi } from "@/lib/api";
import { formatDuration, humanize } from "@/lib/format";
import { CHANNEL_LABEL, interactionSeconds, loadInteractions, type InteractionRow } from "@/lib/interactions";
import { cn } from "@/lib/utils";

const RANGES = [
  { key: "7", label: "7 days", days: 7 },
  { key: "30", label: "30 days", days: 30 },
  { key: "all", label: "All time", days: 0 },
] as const;

export default function ReportsPage() {
  const [rows, setRows] = useState<InteractionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("30");
  const [includeSim, setIncludeSim] = useState(false);

  useEffect(() => {
    loadInteractions()
      .then(setRows)
      .catch(() => setError("Could not load report data. Try again in a moment."))
      .finally(() => setLoading(false));
  }, []);

  const scoped = useMemo(() => {
    const days = RANGES.find((r) => r.key === range)?.days ?? 0;
    const since = days ? Date.now() - days * 86_400_000 : 0;
    return rows.filter((row) => (includeSim || !row.is_simulation) && new Date(row.started_at ?? 0).getTime() >= since);
  }, [rows, range, includeSim]);

  const stats = useMemo(() => {
    const finished = scoped.filter((row) => ["completed", "abandoned", "failed"].includes(row.status));
    const resolved = finished.filter((row) => row.disposition_code === "resolved").length;
    const escalated = finished.filter((row) => row.disposition_code === "escalated").length;
    const durations = scoped.map(interactionSeconds).filter((v): v is number => v != null);
    return {
      total: scoped.length,
      resolvedRate: finished.length ? Math.round((resolved / finished.length) * 100) : null,
      escalatedRate: finished.length ? Math.round((escalated / finished.length) * 100) : null,
      avgDuration: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
    };
  }, [scoped]);

  const daily = useMemo(() => {
    const span = range === "7" ? 7 : 14;
    const buckets = Array.from({ length: span }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (span - 1 - i));
      return { key: d.toDateString(), label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), count: 0 };
    });
    for (const row of scoped) {
      const day = new Date(row.started_at ?? 0);
      day.setHours(0, 0, 0, 0);
      const bucket = buckets.find((b) => b.key === day.toDateString());
      if (bucket) bucket.count += 1;
    }
    return buckets;
  }, [scoped, range]);

  const countBy = (pick: (row: InteractionRow) => string) => {
    const map = new Map<string, number>();
    for (const row of scoped) map.set(pick(row), (map.get(pick(row)) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  };
  const byChannel = countBy((row) => CHANNEL_LABEL[row.channel] ?? humanize(row.channel));
  const byOutcome = countBy((row) => (row.disposition_code ? humanize(row.disposition_code) : "Still open"));

  async function exportCsv() {
    setBusy(true);
    setError("");
    try {
      // Prefer download via fetch with org auth from tenantApi base.
      const data = await tenantApi<{ rows: Record<string, unknown>[] }>(
        "/interactions/export?format=json",
      );
      const header = [
        "id",
        "channel",
        "status",
        "is_simulation",
        "disposition_code",
        "duration_seconds",
        "started_at",
        "ended_at",
        "voice_agent_version_id",
      ];
      const lines = [
        header.join(","),
        ...data.rows.map((row) =>
          header.map((key) => JSON.stringify(row[key] ?? "")).join(","),
        ),
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "interactions.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Could not export interactions.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        description="How many conversations you handle, how they end, and how long they take."
        actions={
          <Button disabled={busy} variant="outline" onClick={() => void exportCsv()}>
            Export CSV
          </Button>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1" role="group" aria-label="Date range">
          {RANGES.map((item) => (
            <Button key={item.key} size="sm" variant={range === item.key ? "default" : "outline"} aria-pressed={range === item.key} onClick={() => setRange(item.key)}>
              {item.label}
            </Button>
          ))}
        </div>
        <label className="text-muted-foreground flex items-center gap-2 text-sm">
          <input type="checkbox" checked={includeSim} onChange={(event) => setIncludeSim(event.target.checked)} />
          Include Simulation tests
        </label>
      </div>
      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Conversations" value={loading ? "…" : String(stats.total)} />
        <Stat label="Resolved" value={stats.resolvedRate == null ? "—" : `${stats.resolvedRate}%`} hint="of finished conversations" />
        <Stat label="Escalated to a person" value={stats.escalatedRate == null ? "—" : `${stats.escalatedRate}%`} hint="of finished conversations" />
        <Stat label="Average duration" value={formatDuration(stats.avgDuration)} />
      </div>

      {!loading && stats.total === 0 ? (
        <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-sm">
          Nothing in this period yet. Reports fill in as calls and chats finish.
          {!includeSim ? " Simulation tests are hidden. Tick “Include Simulation tests” to see them." : ""}
        </p>
      ) : (
        <>
          <section className="rounded-xl border p-4">
            <h2 className="text-sm font-semibold">Conversations per day</h2>
            <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label={`Bar chart of conversations per day. ${daily.map((d) => `${d.label}: ${d.count}`).join(", ")}`}>
              {daily.map((day) => {
                const max = Math.max(1, ...daily.map((d) => d.count));
                return (
                  <div key={day.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-muted-foreground text-[11px] tabular-nums opacity-0 group-hover:opacity-100">{day.count}</span>
                    <div className="bg-brand w-full min-w-1 rounded-t" style={{ height: `${(day.count / max) * 100}%`, minHeight: day.count ? 4 : 1, opacity: day.count ? 1 : 0.25 }} />
                    <span className="text-muted-foreground text-[10px]">{day.label.split(" ")[0]}</span>
                  </div>
                );
              })}
            </div>
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
            <Breakdown title="By channel" rows={byChannel} total={stats.total} />
            <Breakdown title="How they ended" rows={byOutcome} total={stats.total} />
          </div>
        </>
      )}
    </main>
  );
}

function Breakdown({ title, rows, total }: { title: string; rows: [string, number][]; total: number }) {
  return (
    <section className="rounded-xl border p-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      <ul className="mt-3 space-y-2.5">
        {rows.map(([label, count]) => (
          <li key={label} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>{label}</span>
              <span className="text-muted-foreground tabular-nums">{count} · {Math.round((count / Math.max(1, total)) * 100)}%</span>
            </div>
            <div className="bg-muted h-2 overflow-hidden rounded-full">
              <div className={cn("bg-brand/80 h-full rounded-full")} style={{ width: `${(count / Math.max(1, total)) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border p-4">
      <p className="text-muted-foreground text-xs tracking-wide uppercase">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="text-muted-foreground mt-1 text-xs">{hint}</p> : null}
    </div>
  );
}
