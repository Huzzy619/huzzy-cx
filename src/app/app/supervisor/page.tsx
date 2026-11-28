"use client";

import { Bot, Headphones, Radio } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { InterventionStart } from "@/components/intervention-start";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { tenantApi } from "@/lib/api";
import { formatClock, humanize } from "@/lib/format";
import { CHANNEL_LABEL } from "@/lib/interactions";
import { onReconnect, subscribe, useRealtimeState } from "@/lib/realtime";
import { cn } from "@/lib/utils";

type FloorQueue = {
  id: string;
  name: string;
  waiting: number;
  oldest_wait_seconds: number | null;
  target_wait_seconds: number;
  service_level: number | null;
  abandoned_today: number;
};
type FloorPerson = { agent_id: string; name: string; presence: string; active_interactions: number };
type FloorLive = {
  interaction_id: string;
  customer: string;
  queue: string | null;
  channel: string;
  status: string;
  started_at: string | null;
  handled_by: "person" | "waiting" | "ai";
  agent_name: string | null;
  is_simulation: boolean;
};
type Floor = {
  kpis: {
    waiting: number;
    oldest_wait_seconds: number | null;
    service_level: number | null;
    abandoned_today: number;
    ai_live: number;
    people_live: number;
  };
  queues: FloorQueue[];
  people: FloorPerson[];
  live: FloorLive[];
  generated_at: string;
};

const POLL_MS = 15_000;
const SLA_TARGET = 80;

const PRESENCE_TONE: Record<string, string> = {
  available: "bg-verified",
  busy: "bg-critical",
  wrap_up: "bg-degraded",
  break: "bg-degraded",
  offline: "bg-muted-foreground",
};

/** The supervisor's live home (S19 · SPACE-40–43). Colour only when a value breaches its target. */
export default function FloorPage() {
  const [floor, setFloor] = useState<Floor | null>(null);
  const [error, setError] = useState("");
  const [joinError, setJoinError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const realtime = useRealtimeState((s) => s.state);

  const load = useCallback(() => {
    tenantApi<Floor>("/workspace/floor")
      .then((data) => {
        setFloor(data);
        setError("");
      })
      .catch(() => setError("Couldn’t load the floor. Retrying…"));
  }, []);

  useEffect(() => {
    load();
    // Conversation changes push; offers go to agents, so a slow poll keeps queue counts honest too.
    const timer = window.setInterval(load, realtime === "live" ? POLL_MS : POLL_MS / 3);
    let pending: number | undefined;
    const refresh = () => {
      window.clearTimeout(pending);
      pending = window.setTimeout(load, 400);
    };
    const off = subscribe("interaction.updated", refresh);
    const offReconnect = onReconnect(load);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(pending);
      off();
      offReconnect();
    };
  }, [load, realtime]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const age = floor ? Math.floor((now - new Date(floor.generated_at).getTime()) / 1000) : 0;
  const wait = (seconds: number | null) => (seconds === null ? "—" : formatClock(seconds + Math.max(0, age)));

  return (
    <main className="space-y-5">
      <PageHeader
        className="mb-2"
        title="Floor"
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/app/supervisor/queues">Manage queues</Link>
          </Button>
        }
      />
      {error ? <p role="alert" className="text-critical text-sm">{error}</p> : null}
      {!floor ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <>
          <section aria-label="Floor KPIs" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi label="Waiting" value={String(floor.kpis.waiting)} cy="kpi-waiting" alert={floor.kpis.waiting > 0 && (floor.kpis.oldest_wait_seconds ?? 0) > 60} />
            <Kpi label="Oldest wait" value={wait(floor.kpis.oldest_wait_seconds)} alert={(floor.kpis.oldest_wait_seconds ?? 0) > 60} />
            <Kpi
              label="Service level today"
              value={floor.kpis.service_level === null ? "—" : `${floor.kpis.service_level}%`}
              alert={floor.kpis.service_level !== null && floor.kpis.service_level < SLA_TARGET}
            />
            <Kpi label="Abandoned today" value={String(floor.kpis.abandoned_today)} alert={floor.kpis.abandoned_today > 0} />
            <Kpi label="With AI agents" value={String(floor.kpis.ai_live)} />
            <Kpi label="With people" value={String(floor.kpis.people_live)} />
          </section>

          <div className="grid gap-5 xl:grid-cols-2">
            <section data-cy="floor-queues" aria-label="Queues" className="bg-card rounded-xl border">
              <h2 className="border-b px-4 py-3 text-sm font-semibold">Queues</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Queue</TableHead>
                    <TableHead className="text-right">Waiting</TableHead>
                    <TableHead className="text-right">Oldest</TableHead>
                    <TableHead className="text-right">Service level</TableHead>
                    <TableHead className="text-right">Abandoned</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {floor.queues.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-muted-foreground">
                        No queues yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    floor.queues.map((queue) => {
                      const late = (queue.oldest_wait_seconds ?? 0) > queue.target_wait_seconds;
                      const low = queue.service_level !== null && queue.service_level < SLA_TARGET;
                      return (
                        <TableRow key={queue.id}>
                          <TableCell>
                            <Link href={`/app/supervisor/queues/${queue.id}`} className="font-medium hover:underline">
                              {queue.name}
                            </Link>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{queue.waiting}</TableCell>
                          <TableCell className={cn("text-right tabular-nums", late && "text-critical font-semibold")}>{wait(queue.oldest_wait_seconds)}</TableCell>
                          <TableCell className={cn("text-right tabular-nums", low && "text-critical font-semibold")}>
                            {queue.service_level === null ? "—" : `${queue.service_level}%`}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{queue.abandoned_today}</TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </section>

            <section data-cy="floor-people" aria-label="People" className="bg-card rounded-xl border">
              <h2 className="border-b px-4 py-3 text-sm font-semibold">People on the desk</h2>
              {floor.people.length === 0 ? (
                <p className="text-muted-foreground px-4 py-4 text-sm">No one has a desk profile yet. Agents get one when they accept an invite.</p>
              ) : (
                <ul className="divide-y">
                  {floor.people.map((person) => (
                    <li key={person.agent_id} data-cy="person-row" className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <span className={cn("size-2 rounded-full", PRESENCE_TONE[person.presence] ?? "bg-muted-foreground")} aria-hidden />
                      <Link href={`/app/supervisor/agents/${person.agent_id}`} className="flex-1 font-medium hover:underline">
                        {person.name}
                      </Link>
                      <span className="text-muted-foreground">{humanize(person.presence)}</span>
                      <span className="text-muted-foreground tabular-nums">{person.active_interactions} live</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section data-cy="floor-live" aria-label="Live conversations" className="bg-card rounded-xl border">
            <h2 className="border-b px-4 py-3 text-sm font-semibold">Live conversations</h2>
            {joinError ? (
              <p data-cy="floor-join-error" role="alert" className="text-critical border-b px-4 py-2 text-sm">
                {joinError}
              </p>
            ) : null}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Queue</TableHead>
                  <TableHead>With</TableHead>
                  <TableHead className="text-right">Duration</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {floor.live.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-muted-foreground">
                      Nothing live right now.
                    </TableCell>
                  </TableRow>
                ) : (
                  floor.live.map((row) => {
                    const seconds = row.started_at ? Math.max(0, Math.floor((now - new Date(row.started_at).getTime()) / 1000)) : null;
                    return (
                      <TableRow key={row.interaction_id}>
                        <TableCell>
                          <Link href={`/app/interactions/${row.interaction_id}`} className="font-medium hover:underline">
                            {row.customer || "Unknown caller"}
                          </Link>
                          <span className="text-muted-foreground block text-xs">{CHANNEL_LABEL[row.channel] ?? humanize(row.channel)}</span>
                        </TableCell>
                        <TableCell>{row.queue ?? "—"}</TableCell>
                        <TableCell>
                          {row.handled_by === "person" ? (
                            <span className="inline-flex items-center gap-1.5"><Headphones size={14} aria-hidden /> {row.agent_name}</span>
                          ) : row.handled_by === "waiting" ? (
                            <Badge variant="outline" className="border-degraded/40 bg-degraded-bg text-degraded">Waiting for a person</Badge>
                          ) : (
                            <span className="text-ai inline-flex items-center gap-1.5"><Bot size={14} aria-hidden /> AI agent</span>
                          )}
                          {row.is_simulation ? <Badge variant="secondary" className="ml-2">Simulation</Badge> : null}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{seconds === null ? "—" : formatClock(seconds)}</TableCell>
                        <TableCell className="space-x-1 text-right whitespace-nowrap">
                          {row.handled_by !== "waiting" ? (
                            <span data-cy="floor-intervene">
                              <InterventionStart interactionId={row.interaction_id} customerName={row.customer || "Unknown caller"} onError={setJoinError} />
                            </span>
                          ) : null}
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/app/interactions/${row.interaction_id}`}>
                              <Radio size={14} /> Open
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </section>
        </>
      )}
    </main>
  );
}

function Kpi({ label, value, alert = false, cy }: { label: string; value: string; alert?: boolean; cy?: string }) {
  return (
    <div className={cn("bg-card rounded-xl border px-4 py-3", alert && "border-critical/40")}>
      <p className="text-muted-foreground text-xs">{label}</p>
      <p data-cy={cy} className={cn("text-metric font-semibold tabular-nums", alert && "text-critical")}>
        {value}
      </p>
    </div>
  );
}
