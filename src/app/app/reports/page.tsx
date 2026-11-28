"use client";

import { useEffect, useMemo, useState } from "react";

import { SampleBadge, SampleBanner, SampleOffer } from "@/components/activation/sample";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { sampleMetrics, sampleSuperseded, showsSample, useOnboardingProfile } from "@/lib/activation";
import { tenantApi } from "@/lib/api";
import { useSessionStore } from "@/stores/session";
import { formatDate, formatDuration, humanize } from "@/lib/format";
import { PartialNotice } from "@/components/console/partial-notice";
import { CHANNEL_LABEL, interactionSeconds, loadInteractionsWithTotal, type InteractionRow } from "@/lib/interactions";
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
  const [total, setTotal] = useState(0);
  const persona = useSessionStore((state) => state.principal?.persona);
  const canManage = persona === "owner" || persona === "admin";
  const { profile, reload: reloadProfile } = useOnboardingProfile(canManage);
  const sample = sampleMetrics(profile);
  const [reloadKey, setReloadKey] = useState(0);
  const refresh = () => {
    reloadProfile();
    setReloadKey((n) => n + 1);
  };

  useEffect(() => {
    loadInteractionsWithTotal()
      .then((page) => {
        setRows(page.rows);
        setTotal(page.total);
      })
      .catch(() => setError("Could not load report data. Try again in a moment."))
      .finally(() => setLoading(false));
  }, [reloadKey]);

  const scoped = useMemo(() => {
    const days = RANGES.find((r) => r.key === range)?.days ?? 0;
    const since = days ? Date.now() - days * 86_400_000 : 0;
    // Sample mode shows only sample rows; otherwise sample rows never count (ACT-32).
    return rows.filter(
      (row) =>
        Boolean(row.is_sample) === sample &&
        (includeSim || !row.is_simulation) &&
        new Date(row.started_at ?? 0).getTime() >= since,
    );
  }, [rows, range, includeSim, sample]);

  // Headline figures come from the server over the whole range (INS-10), never from one page of rows.
  const [server, setServer] = useState<{
    conversations: number;
    ai_resolved_rate: number | null;
    escalated_rate: number | null;
    avg_handle_seconds: number | null;
  } | null>(null);
  useEffect(() => {
    const days = RANGES.find((r) => r.key === range)?.days ?? 0;
    const to = new Date();
    const from = days ? new Date(to.getTime() - days * 86_400_000) : new Date("2000-01-01T00:00:00Z");
    const qs = new URLSearchParams({ from: from.toISOString(), to: to.toISOString(), include_simulation: String(includeSim), mode: sample ? "sample" : "real" });
    let cancelled = false;
    setServer(null);
    tenantApi<{ current: NonNullable<typeof server> }>(`/analytics/summary?${qs.toString()}`)
      .then((body) => !cancelled && setServer(body.current))
      .catch(() => !cancelled && setError("Could not load report figures. Try again in a moment."));
    return () => {
      cancelled = true;
    };
  }, [range, includeSim, sample, reloadKey]);
  const stats = {
    total: server?.conversations ?? null,
    resolvedRate: server?.ai_resolved_rate ?? null,
    escalatedRate: server?.escalated_rate ?? null,
    avgDuration: server?.avg_handle_seconds ?? null,
  };

  const daily = useMemo(() => {
    // One bar per day of the range (INS-14). "All time" shows the last 30 days.
    const span = range === "7" ? 7 : 30;
    const buckets = Array.from({ length: span }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (span - 1 - i));
      return { key: d.toDateString(), label: formatDate(d, { year: undefined }), day: d.getDate(), count: 0 };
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
      {canManage && showsSample(profile) ? <SampleBanner onRemoved={refresh} autoOff={sampleSuperseded(profile)} /> : null}
      <PartialNotice shown={rows.length} total={total} hint="These figures cover only those conversations, whatever range you pick." />
      {error ? <p role="alert" className="text-sm text-critical">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat sample={sample} label="Conversations" value={stats.total === null ? "…" : String(stats.total)} />
        <Stat sample={sample} label="AI resolved" value={stats.resolvedRate == null ? "—" : `${Math.round(stats.resolvedRate)}%`} hint="finished with no person, outcome resolved" />
        <Stat sample={sample} label="Escalated to a person" value={stats.escalatedRate == null ? "—" : `${Math.round(stats.escalatedRate)}%`} hint="of finished conversations" />
        <Stat sample={sample} label="Average duration" value={formatDuration(stats.avgDuration)} />
      </div>

      {!loading && stats.total === 0 ? (
        <div className="space-y-3">
          <p data-cy="reports-empty" className="text-muted-foreground rounded-xl border border-dashed p-6 text-sm">
            Nothing in this period yet. Reports fill in as calls and chats finish.
            {!includeSim ? " Simulation tests are hidden. Tick “Include Simulation tests” to see them." : ""}
          </p>
          {canManage && profile && profile.sample_count === 0 && !profile.has_real_conversations ? <SampleOffer onEnabled={refresh} /> : null}
        </div>
      ) : (
        <>
          <section className="rounded-xl border p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold">Conversations per day {sample ? <SampleBadge /> : null}</h2>
            <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label={`Bar chart of conversations per day. ${daily.map((d) => `${d.label}: ${d.count}`).join(", ")}`}>
              {daily.map((day) => {
                const max = Math.max(1, ...daily.map((d) => d.count));
                return (
                  <div key={day.key} data-cy="day-bar" className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-muted-foreground text-2xs tabular-nums opacity-0 group-hover:opacity-100">{day.count}</span>
                    <div className="bg-brand w-full min-w-1 rounded-t" style={{ height: `${(day.count / max) * 100}%`, minHeight: day.count ? 4 : 1, opacity: day.count ? 1 : 0.25 }} />
                    <span className="text-muted-foreground text-2xs">{day.day}</span>
                  </div>
                );
              })}
            </div>
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
            <Breakdown sample={sample} title="By channel" rows={byChannel} total={scoped.length} />
            <Breakdown sample={sample} title="How they ended" rows={byOutcome} total={scoped.length} />
          </div>
        </>
      )}
    </main>
  );
}

function Breakdown({ title, rows, total, sample = false }: { title: string; rows: [string, number][]; total: number; sample?: boolean }) {
  return (
    <section className="rounded-xl border p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">{title} {sample ? <SampleBadge /> : null}</h2>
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

function Stat({ label, value, hint, sample = false }: { label: string; value: string; hint?: string; sample?: boolean }) {
  return (
    <div className="rounded-xl border p-4" data-cy="stat" data-label={label}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground text-xs tracking-wide uppercase">{label}</p>
        {sample ? <SampleBadge /> : null}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums" data-cy="stat-value">
        {value}
      </p>
      {hint ? <p className="text-muted-foreground mt-1 text-xs">{hint}</p> : null}
    </div>
  );
}
