"use client";

import { ArrowDownRight, ArrowUpRight, Clock3, Star, Target, TrendingUp, Users } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const kpis = [
  { label: "Average handle time", value: "4:12", delta: "-8.2%", up: false, detail: "Target 4:30 · On track", icon: Clock3, tone: "green" },
  { label: "Customer satisfaction", value: "4.7", delta: "+0.3", up: true, detail: "Across 186 rated interactions", icon: Star, tone: "violet" },
  { label: "Occupancy", value: "82%", delta: "+2.1%", up: true, detail: "Healthy, below burnout range", icon: Users, tone: "blue" },
  { label: "Adherence", value: "94%", delta: "-1.0%", up: false, detail: "Schedule adherence this week", icon: Target, tone: "orange" },
];

const weekly = [
  { day: "Mon", handle: 72, csat: 4.6 },
  { day: "Tue", handle: 88, csat: 4.5 },
  { day: "Wed", handle: 64, csat: 4.8 },
  { day: "Thu", handle: 95, csat: 4.7 },
  { day: "Fri", handle: 78, csat: 4.9 },
  { day: "Sat", handle: 52, csat: 4.8 },
  { day: "Sun", handle: 41, csat: 4.9 },
];

const breakdown = [
  { channel: "Voice", share: 46, resolved: 128 },
  { channel: "Chat", share: 28, resolved: 96 },
  { channel: "WhatsApp", share: 18, resolved: 74 },
  { channel: "AI assisted", share: 8, resolved: 33 },
];

const toneStyles: Record<string, string> = {
  orange: "bg-brand/10 text-brand",
  green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  blue: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
};

export default function PerformancePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Your performance"
        description="A personal view of how you're serving customers this week."
        actions={
          <Badge variant="outline" className="font-normal">
            This week · 09–15 Oct
          </Badge>
        }
      />
      <p className="text-muted-foreground -mt-4 text-xs font-medium tracking-wide uppercase">
        Workspace · Performance
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="gap-2 py-4 shadow-sm">
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={cn("grid size-8 place-items-center rounded-lg", toneStyles[kpi.tone])}>
                    <Icon size={15} />
                  </span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "gap-0.5",
                      kpi.up ? "text-emerald-600" : "text-muted-foreground",
                    )}
                  >
                    {kpi.up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                    {kpi.delta}
                  </Badge>
                </div>
                <b className="block text-2xl font-semibold tracking-tight">{kpi.value}</b>
                <span className="block text-sm font-medium">{kpi.label}</span>
                <small className="text-muted-foreground">{kpi.detail}</small>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>Daily handle time</CardTitle>
              <CardDescription>Seconds per interaction, relative to your daily target</CardDescription>
            </div>
            <Badge variant="secondary" className="gap-1 text-emerald-600">
              <TrendingUp size={12} /> Trending down
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="flex items-end justify-between gap-2 pt-2">
              {weekly.map((item) => (
                <div className="flex flex-1 flex-col items-center gap-2" key={item.day}>
                  <div className="bg-muted flex h-32 w-full max-w-10 items-end overflow-hidden rounded-md">
                    <i
                      className="bg-brand block w-full rounded-t-md"
                      style={{ height: `${item.handle}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{item.day}</span>
                  <small className="text-muted-foreground">{Math.round(item.handle * 3.4)}s</small>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Channel mix</CardTitle>
            <CardDescription>Share of interactions handled this week</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {breakdown.map((item) => (
              <div className="space-y-1.5" key={item.channel}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{item.channel}</span>
                  <span className="text-muted-foreground">
                    {item.share}% · {item.resolved}
                  </span>
                </div>
                <div className="bg-muted h-2 overflow-hidden rounded-full">
                  <i className="bg-brand block h-full rounded-full" style={{ width: `${item.share}%` }} />
                </div>
              </div>
            ))}
            <Link
              className="text-brand inline-flex items-center gap-1 pt-2 text-sm font-semibold hover:underline"
              href="/app/workspace/history"
            >
              Open full history <ArrowUpRight size={13} />
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-4 py-3 text-sm">
        <span className="inline-flex items-center gap-2">
          <i className="bg-brand size-1.5 rounded-full" /> Preview analytics
        </span>
        <span>Metrics are simulated. No live performance feed is connected.</span>
      </div>
    </div>
  );
}
