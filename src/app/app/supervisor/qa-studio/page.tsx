"use client";

import { ArrowUpRight, ClipboardCheck, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { qaEvaluations } from "@/lib/supervisor-data";
import { cn } from "@/lib/utils";

const filters = ["All", "Pending", "In review", "Complete"] as const;

const avatarTone: Record<string, string> = {
  peach: "bg-[#f2ddd1] text-[#875947]",
  blue: "bg-[#dce6f3] text-[#586d8a]",
  lavender: "bg-[#e7e0f0] text-[#6c6089]",
  green: "bg-[#dcecdf] text-[#4f755c]",
  yellow: "bg-[#f3e9c9] text-[#8d724c]",
};

const statusVariant: Record<string, string> = {
  Pending: "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  "In review": "border-sky-300 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  Complete: "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
};

export default function QaStudioPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const rows = qaEvaluations.filter((row) => filter === "All" || row.status === filter);

  return (
    <main className="space-y-6">
      <PageHeader
        title="Quality assurance"
        description="Score conversations against your quality framework."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="gap-0 py-4">
          <CardContent className="flex items-center gap-3">
            <span className="bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-lg">
              <ClipboardCheck size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground text-xs font-medium">Awaiting review</p>
              <p className="text-xl font-semibold tracking-tight tabular-nums">02</p>
            </div>
            <p className="text-muted-foreground text-right text-[11px]">Assigned to you</p>
          </CardContent>
        </Card>
        <Card className="gap-0 py-4">
          <CardContent className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
              <Star size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground text-xs font-medium">Team average</p>
              <p className="text-xl font-semibold tracking-tight tabular-nums">84%</p>
            </div>
            <p className="text-muted-foreground text-right text-[11px]">Last 30 days</p>
          </CardContent>
        </Card>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <div className="border-b px-4 py-3">
          <Tabs value={filter} onValueChange={(v) => setFilter(v as (typeof filters)[number])}>
            <TabsList>
              {filters.map((item) => (
                <TabsTrigger key={item} value={item}>
                  {item}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <CardContent className="divide-y p-0">
          {rows.map((row) => (
            <Link
              key={row.id}
              href={`/app/supervisor/qa-studio/${row.id}`}
              className="hover:bg-muted/50 flex items-center gap-3 px-4 py-3 transition-colors"
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold",
                  avatarTone[row.color],
                )}
              >
                {row.initials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{row.customer}</span>
                  <Badge variant="outline" className={cn(statusVariant[row.status])}>
                    {row.status}
                  </Badge>
                </div>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {row.agent} · {row.queue} · {row.date}
                </p>
                {row.flags.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {row.flags.map((flag) => (
                      <Badge key={flag} variant="secondary" className="rounded-md text-[10px]">
                        {flag}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>
              <span className="text-sm font-semibold tabular-nums">
                {row.score !== null ? `${row.score}%` : "—"}
              </span>
              <ArrowUpRight size={15} className="text-muted-foreground shrink-0" />
            </Link>
          ))}
        </CardContent>
      </Card>
    </main>
  );
}
