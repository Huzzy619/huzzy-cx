"use client";

import { ArrowDown, ArrowUp, Sparkles } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { SampleBadge } from "@/components/activation/sample";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { tenantApi } from "@/lib/api";
import { formatDuration } from "@/lib/format";
import { subscribe } from "@/lib/realtime";
import { cn } from "@/lib/utils";

type Summary = {
  conversations: number;
  finished: number;
  ai_resolved_rate: number | null;
  escalated_rate: number | null;
  abandoned_rate: number | null;
  human_resolved_rate: number | null;
  avg_handle_seconds: number | null;
};
type SummaryResponse = { current: Summary; previous?: Summary; delta?: Partial<Record<keyof Summary, number | null>> };
type Reason = { key: string; label: string; count: number; example: string };
type AgentRow = { agent_id: string; name: string; conversations: number; ai_resolved_rate: number | null; escalated_rate: number | null };

const PERIODS = [
  { key: "today", label: "Today" },
  { key: "7", label: "7 days" },
  { key: "30", label: "30 days" },
] as const;
type Period = (typeof PERIODS)[number]["key"];

function rangeFor(period: Period) {
  const to = new Date();
  const from = new Date(to);
  if (period === "today") from.setHours(0, 0, 0, 0);
  else from.setDate(from.getDate() - Number(period));
  return { from: from.toISOString(), to: to.toISOString() };
}

const pct = (value: number | null | undefined) => (value === null || value === undefined ? "—" : `${Math.round(value)}%`);

/**
 * Fleet home (FLEET-10…15): what the AI agents did, how well, and why they handed over — from the
 * server's analytics over the whole period (no page-of-rows maths). Lower is better for escalations,
 * abandonment and handle time, so their deltas are coloured the other way round (TOK-52).
 */
export function FleetHome({ sample = false }: { sample?: boolean } = {}) {
  // Sample conversations span the last week, so sample mode opens on 7 days (ACT-32).
  const [period, setPeriod] = useState<Period>(sample ? "7" : "today");
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [reasons, setReasons] = useState<Reason[]>([]);
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    const { from, to } = rangeFor(period);
    const qs = new URLSearchParams({ from, to, mode: sample ? "sample" : "real" }).toString();
    Promise.all([
      tenantApi<SummaryResponse>(`/analytics/summary?${qs}&compare=previous`),
      tenantApi<{ items: Reason[] }>(`/analytics/escalation-reasons?${qs}`),
      tenantApi<{ items: AgentRow[] }>(`/analytics/agents?${qs}`),
    ])
      .then(([s, r, a]) => {
        setSummary(s);
        setReasons(r.items);
        setAgents(a.items);
        setError(false);
      })
      .catch(() => setError(true));
  }, [period, sample]);

  useEffect(() => {
    setSummary(null);
    load();
    // Tiles follow live conversation changes, at most every 10s (FLEET-17).
    let timer: number | undefined;
    let last = 0;
    const off = subscribe("interaction.updated", () => {
      window.clearTimeout(timer);
      const wait = Math.max(0, 10_000 - (Date.now() - last));
      timer = window.setTimeout(() => {
        last = Date.now();
        load();
      }, wait);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, [load]);

  const current = summary?.current;
  const delta = summary?.delta ?? {};
  const attention: { text: string; href: string }[] = [];
  if (current && (delta.escalated_rate ?? 0) >= 10) {
    attention.push({ text: `Escalations are up ${Math.round(delta.escalated_rate!)} points on the previous period${reasons[0] ? ` — mostly “${reasons[0].label.toLowerCase()}”` : ""}.`, href: "/app/interactions?view=escalated" });
  }
  if (current && (current.abandoned_rate ?? 0) >= 10) {
    attention.push({ text: `${pct(current.abandoned_rate)} of conversations were abandoned.`, href: "/app/interactions?view=all" });
  }
  if (current && current.escalated_rate !== null && current.escalated_rate >= 30) {
    attention.push({ text: `${pct(current.escalated_rate)} of conversations needed a person.`, href: "/app/interactions?view=escalated" });
  }

  return (
    <section data-cy="fleet-home" aria-label="AI fleet" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">Your AI agents {sample ? <SampleBadge /> : null}</h2>
        <div className="flex gap-1" role="group" aria-label="Period">
          {PERIODS.map((option) => (
            <Button key={option.key} size="sm" variant={period === option.key ? "default" : "outline"} aria-pressed={period === option.key} onClick={() => setPeriod(option.key)}>
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-critical text-sm">Couldn’t load fleet figures. They refresh on their own when the connection is back.</p>
      ) : !current ? (
        <Skeleton className="h-28 w-full" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Tile sample={sample} cy="tile-conversations" label="Conversations" value={current.conversations.toLocaleString()} change={delta.conversations} unit="" />
            <Tile sample={sample} cy="tile-ai-resolved" label="AI resolved" value={pct(current.ai_resolved_rate)} change={delta.ai_resolved_rate} unit=" pts" hint="Finished with no person involved and the AI's outcome resolved." />
            <Tile sample={sample} cy="tile-escalated" label="Escalated to a person" value={pct(current.escalated_rate)} change={delta.escalated_rate} unit=" pts" lowerIsBetter hint="Finished conversations a person accepted." />
            <Tile sample={sample} cy="tile-handle" label="Average handle time" value={current.avg_handle_seconds === null ? "—" : formatDuration(current.avg_handle_seconds)} change={delta.avg_handle_seconds} unit="s" lowerIsBetter />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div data-cy="fleet-attention" className="bg-card rounded-xl border p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles size={15} className="text-ai" aria-hidden /> Needs attention
              </h3>
              {attention.length === 0 ? (
                <p className="text-muted-foreground mt-2 text-sm">Nothing needs you right now.</p>
              ) : (
                <ul className="mt-2 space-y-2 text-sm">
                  {attention.map((item) => (
                    <li key={item.text}>
                      <Link href={item.href} className="hover:underline">
                        {item.text}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div data-cy="fleet-reasons" className="bg-card rounded-xl border p-4">
              <h3 className="text-sm font-semibold">Top escalation reasons</h3>
              {reasons.length === 0 ? (
                <p className="text-muted-foreground mt-2 text-sm">No escalations in this period.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-sm">
                  {reasons.slice(0, 5).map((reason) => (
                    <li key={reason.key} className="flex items-center justify-between gap-3" title={reason.example}>
                      <Link href="/app/interactions?view=escalated" className="hover:underline">
                        {reason.label}
                      </Link>
                      <span className="tabular-nums font-medium">{reason.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="bg-card overflow-x-auto rounded-xl border">
            <table className="w-full text-sm" data-cy="fleet-agents">
              <thead className="text-muted-foreground text-left text-xs">
                <tr className="border-b">
                  <th className="px-4 py-2 font-medium">Agent</th>
                  <th className="px-4 py-2 text-right font-medium">Conversations</th>
                  <th className="px-4 py-2 text-right font-medium">AI resolved</th>
                  <th className="px-4 py-2 text-right font-medium">Escalated</th>
                </tr>
              </thead>
              <tbody>
                {agents.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-muted-foreground px-4 py-3">
                      No agent-handled conversations in this period.
                    </td>
                  </tr>
                ) : (
                  agents.map((row) => (
                    <tr key={row.agent_id} className="border-b last:border-0">
                      <td className="px-4 py-2">
                        <Link href={`/app/designer/voice-agents/${row.agent_id}`} className="font-medium hover:underline">
                          {row.name}
                        </Link>
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">{row.conversations}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{pct(row.ai_resolved_rate)}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{pct(row.escalated_rate)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Tile({
  label,
  value,
  change,
  unit,
  lowerIsBetter = false,
  hint,
  cy,
  sample = false,
}: {
  label: string;
  value: string;
  change: number | null | undefined;
  unit: string;
  lowerIsBetter?: boolean;
  hint?: string;
  cy: string;
  sample?: boolean;
}) {
  const hasChange = typeof change === "number" && change !== 0;
  const better = hasChange && (lowerIsBetter ? change! < 0 : change! > 0);
  return (
    <div data-cy={cy} className="bg-card rounded-xl border px-4 py-3" title={hint}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground text-xs">{label}</p>
        {sample ? <SampleBadge /> : null}
      </div>
      <p className="text-metric font-semibold tabular-nums">{value}</p>
      <p className={cn("text-xs tabular-nums", !hasChange ? "text-muted-foreground" : better ? "text-verified" : "text-critical")}>
        {hasChange ? (
          <span className="inline-flex items-center gap-0.5">
            {change! > 0 ? <ArrowUp size={12} aria-hidden /> : <ArrowDown size={12} aria-hidden />}
            {change! > 0 ? "+" : ""}
            {Math.round(change! * 10) / 10}
            {unit} vs previous
          </span>
        ) : (
          "No change vs previous"
        )}
      </p>
    </div>
  );
}
