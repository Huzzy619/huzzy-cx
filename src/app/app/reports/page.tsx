"use client";

import { useEffect, useMemo, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { tenantApi, tenantPage } from "@/lib/api";

type Interaction = {
  id: string;
  status: string;
  is_simulation?: boolean;
  started_at?: string | null;
  ended_at?: string | null;
};

export default function ReportsPage() {
  const [rows, setRows] = useState<Interaction[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    tenantPage<Interaction>("/interactions")
      .then(setRows)
      .catch(() => setError("Could not load report data."));
  }, []);

  const stats = useMemo(() => {
    const total = rows.length;
    const simulations = rows.filter((row) => row.is_simulation).length;
    const live = total - simulations;
    const completed = rows.filter((row) =>
      ["completed", "ended", "wrap_up", "processing"].includes(row.status),
    ).length;
    const durations = rows
      .map((row) => {
        if (!row.started_at || !row.ended_at) return null;
        return (
          (new Date(row.ended_at).getTime() - new Date(row.started_at).getTime()) / 1000
        );
      })
      .filter((value): value is number => value != null && value >= 0);
    const avgDuration =
      durations.length === 0
        ? null
        : Math.round(durations.reduce((a, b) => a + b, 0) / durations.length);
    return { total, simulations, live, completed, avgDuration };
  }, [rows]);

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
        title="Reports"
        description="Counts from real interaction records (including Simulation sessions)."
        actions={
          <Button disabled={busy} variant="outline" onClick={() => void exportCsv()}>
            Export CSV
          </Button>
        }
      />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Interactions" value={String(stats.total)} />
        <Stat label="Live" value={String(stats.live)} />
        <Stat label="Simulation" value={String(stats.simulations)} />
        <Stat
          label="Avg duration"
          value={stats.avgDuration == null ? "—" : `${stats.avgDuration}s`}
        />
      </div>
      <p className="text-muted-foreground text-sm">
        Completed or wrapping up: {stats.completed}. Run Simulation test calls or take desk
        traffic to populate these numbers.
      </p>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-4">
      <p className="text-muted-foreground text-xs tracking-wide uppercase">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}
