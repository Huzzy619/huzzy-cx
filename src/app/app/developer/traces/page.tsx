"use client";

import { ArrowLeft, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { traces } from "@/lib/developer-data";
import { cn } from "@/lib/utils";

const spanTone: Record<string, string> = {
  blue: "bg-sky-500",
  violet: "bg-violet-500",
  orange: "bg-brand",
  green: "bg-emerald-500",
  red: "bg-red-500",
  muted: "bg-muted-foreground/40",
};

export default function TracesPage() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>("tr-9f31");
  const filtered = traces.filter(
    (trace) =>
      !query ||
      trace.endpoint.toLowerCase().includes(query.toLowerCase()) ||
      trace.id.includes(query),
  );
  const maxMs = Math.max(...traces.map((trace) => trace.durationMs));

  return (
    <main className="space-y-6">
      <PageHeader
        title="Request traces"
        description="Inspect latency and spans for recent API calls."
        actions={
          <Button variant="outline" asChild>
            <Link href="/app/developer/webhooks">
              <ArrowLeft size={13} /> Webhooks
            </Link>
          </Button>
        }
      />

      <Card className="gap-0 overflow-hidden py-0">
        <div className="border-b px-4 py-3">
          <label className="relative block max-w-md">
            <Search
              size={15}
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            />
            <Input
              className="pl-9"
              aria-label="Search traces"
              placeholder="Search by endpoint or trace ID"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <CardContent className="divide-y p-0">
          <div className="text-muted-foreground hidden grid-cols-[140px_1fr_72px_88px_88px] gap-3 px-4 py-2 text-[11px] font-medium tracking-wide uppercase md:grid">
            <span>Trace</span>
            <span>Endpoint</span>
            <span>Status</span>
            <span>Duration</span>
            <span>Time</span>
          </div>
          {filtered.map((trace) => (
            <div key={trace.id}>
              <button
                type="button"
                className="hover:bg-muted/50 grid w-full grid-cols-1 gap-2 px-4 py-3 text-left transition-colors md:grid-cols-[140px_1fr_72px_88px_88px] md:items-center md:gap-3"
                onClick={() => setOpen(open === trace.id ? null : trace.id)}
              >
                <code className="font-mono text-xs">{trace.id}</code>
                <span className="truncate text-sm">
                  <b className="mr-1.5">{trace.method}</b>
                  {trace.endpoint}
                </span>
                <Badge
                  variant="outline"
                  className={cn(
                    "w-fit tabular-nums",
                    Math.floor(trace.status / 100) === 2 &&
                      "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
                    Math.floor(trace.status / 100) === 4 &&
                      "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300",
                    Math.floor(trace.status / 100) === 5 &&
                      "border-red-300 bg-red-500/10 text-red-800 dark:text-red-300",
                  )}
                >
                  {trace.status}
                </Badge>
                <span className="text-muted-foreground text-xs tabular-nums">
                  {trace.durationMs} ms
                </span>
                <span className="text-muted-foreground text-xs">{trace.time}</span>
              </button>
              {open === trace.id ? (
                <div className="bg-muted/30 space-y-2 border-t px-4 py-3">
                  {trace.spans.map((span) => (
                    <div
                      key={span.label}
                      className="grid grid-cols-[1fr_2fr_64px] items-center gap-3 text-xs"
                    >
                      <span className="truncate font-medium">{span.label}</span>
                      <div className="bg-muted h-2 overflow-hidden rounded-full">
                        <div
                          className={cn(
                            "h-full rounded-full",
                            spanTone[span.tone] ?? spanTone.muted,
                          )}
                          style={{ width: `${Math.max(4, (span.ms / maxMs) * 100)}%` }}
                        />
                      </div>
                      <span className="text-muted-foreground text-right tabular-nums">
                        {span.ms} ms
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
          {filtered.length === 0 ? (
            <div className="text-muted-foreground px-4 py-8 text-center text-sm">
              No traces match your search.
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="bg-muted/50 text-muted-foreground flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm">
        <Badge variant="secondary" className="rounded-md text-[10px]">
          Preview traces
        </Badge>
        <span>Latency data is simulated. No live telemetry is connected.</span>
      </div>
    </main>
  );
}
