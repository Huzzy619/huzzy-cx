"use client";

import { ArrowUpRight, Clock3, RefreshCw, TrendingDown, TrendingUp, Users, Waypoints } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { queueRows } from "@/lib/supervisor-data";
import { cn } from "@/lib/utils";

export default function QueuesPage() {
  const [updated, setUpdated] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setUpdated((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const totalWaiting = queueRows.reduce((sum, row) => sum + row.waiting, 0);
  const totalAvailable = queueRows.reduce((sum, row) => sum + row.available, 0);
  const avgServiceLevel = Math.round(
    queueRows.reduce((sum, row) => sum + row.serviceLevel, 0) / queueRows.length,
  );

  return (
    <main className="space-y-6">
      <PageHeader
        title="Queue health"
        description="Live service levels across every inbound queue."
        actions={
          <Badge variant="outline" className="gap-1.5 font-medium">
            <RefreshCw size={13} className="text-brand" />
            Updated {updated}s ago
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryCard
          icon={<Waypoints size={16} />}
          iconClass="bg-brand/10 text-brand"
          label="Waiting now"
          value={String(totalWaiting).padStart(2, "0")}
          detail="Across all queues"
        />
        <SummaryCard
          icon={<Users size={16} />}
          iconClass="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          label="Agents available"
          value={String(totalAvailable).padStart(2, "0")}
          detail="Ready to take work"
        />
        <SummaryCard
          icon={<Clock3 size={16} />}
          iconClass="bg-sky-500/10 text-sky-700 dark:text-sky-400"
          label="Avg service level"
          value={`${avgServiceLevel}%`}
          detail="Across queues today"
        />
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Queue</TableHead>
                <TableHead>Waiting</TableHead>
                <TableHead>Available</TableHead>
                <TableHead>Longest</TableHead>
                <TableHead>Service level</TableHead>
                <TableHead>Abandoned</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {queueRows.map((row) => {
                const healthy = row.serviceLevel >= row.slaTarget;
                return (
                  <TableRow key={row.id} className="group">
                    <TableCell>
                      <Link
                        href={`/app/supervisor/queues/${row.id}`}
                        className="block hover:text-brand"
                      >
                        <span className="font-medium">{row.name}</span>
                        <span className="text-muted-foreground mt-0.5 block text-xs">
                          {row.agentsOnCall} on call
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell
                      className={cn(
                        "font-medium tabular-nums",
                        row.waiting > 5 && "text-amber-600 dark:text-amber-400",
                      )}
                    >
                      {row.waiting}
                    </TableCell>
                    <TableCell className="tabular-nums">{row.available}</TableCell>
                    <TableCell>
                      <span className="text-muted-foreground inline-flex items-center gap-1.5">
                        <Clock3 size={12} /> {row.longestWait}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-[140px] items-center gap-2">
                        <div className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              healthy ? "bg-emerald-500" : "bg-amber-500",
                            )}
                            style={{ width: `${row.serviceLevel}%` }}
                          />
                        </div>
                        <span
                          className={cn(
                            "inline-flex items-center gap-0.5 text-xs font-medium tabular-nums",
                            healthy
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-amber-700 dark:text-amber-400",
                          )}
                        >
                          {row.serviceLevel}%{" "}
                          {healthy ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">{row.abandoned}</TableCell>
                    <TableCell>
                      <Link
                        href={`/app/supervisor/queues/${row.id}`}
                        className="text-muted-foreground hover:text-foreground inline-flex"
                        aria-label={`Open ${row.name}`}
                      >
                        <ArrowUpRight size={14} />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="text-muted-foreground border-t py-3 text-xs">
          Illustrative real-time metrics · no live telephony feed connected.
        </CardFooter>
      </Card>
    </main>
  );
}

function SummaryCard({
  icon,
  iconClass,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  iconClass: string;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <Card className="gap-0 py-4">
      <CardContent className="flex items-center gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", iconClass)}>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground text-xs font-medium">{label}</p>
          <p className="text-xl font-semibold tracking-tight tabular-nums">{value}</p>
        </div>
        <p className="text-muted-foreground max-w-[7rem] text-right text-[11px] leading-snug">
          {detail}
        </p>
      </CardContent>
    </Card>
  );
}
