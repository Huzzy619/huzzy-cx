"use client";

import {
  ArrowLeft,
  ClipboardCheck,
  MessageSquare,
  Phone,
  Radio,
  ShieldCheck,
  UserRoundCog,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { agentProfiles, type AgentActivity } from "@/lib/supervisor-data";
import { cn } from "@/lib/utils";
import { useInterventionStore } from "@/stores/intervention";
import type { InterventionMode } from "@/stores/intervention";

const avatarTone: Record<string, string> = {
  peach: "bg-[#f2ddd1] text-[#875947]",
  blue: "bg-[#dce6f3] text-[#586d8a]",
  lavender: "bg-[#e7e0f0] text-[#6c6089]",
  green: "bg-[#dcecdf] text-[#4f755c]",
  yellow: "bg-[#f3e9c9] text-[#8d724c]",
};

const stateTone: Record<string, string> = {
  "On call": "border-sky-300 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  Available: "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  "After call": "border-violet-300 bg-violet-500/10 text-violet-800 dark:text-violet-300",
  "On break": "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  Away: "border-border bg-muted text-muted-foreground",
};

const kindIcon: Record<AgentActivity["kind"], { icon: typeof Phone; tone: string }> = {
  call: { icon: Phone, tone: "bg-muted text-muted-foreground" },
  qa: { icon: ShieldCheck, tone: "bg-brand/10 text-brand" },
  coaching: { icon: MessageSquare, tone: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  presence: { icon: Radio, tone: "bg-muted text-muted-foreground" },
  ticket: { icon: ClipboardCheck, tone: "bg-muted text-muted-foreground" },
};

const interventions: { mode: InterventionMode; label: string; icon: typeof Radio }[] = [
  { mode: "monitor", label: "Monitor", icon: Radio },
  { mode: "whisper", label: "Whisper", icon: Radio },
  { mode: "barge", label: "Barge in", icon: Phone },
  { mode: "takeover", label: "Take over", icon: ShieldCheck },
];

export default function AgentDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const agent = agentProfiles[params.id];
  const { start } = useInterventionStore();
  const [toast, setToast] = useState("");

  if (!agent) {
    return (
      <main className="space-y-6">
        <PageHeader
          title="Agent not found"
          description="This agent is not part of the current roster preview."
        />
        <Card>
          <CardContent>
            <Button onClick={() => router.push("/app/supervisor/agents")}>
              <ArrowLeft size={14} /> Back to roster
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="space-y-6">
      <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 w-fit" asChild>
        <Link href="/app/supervisor/agents">
          <ArrowLeft size={14} /> Back to agent roster
        </Link>
      </Button>

      <PageHeader
        title={agent.name}
        description={`${agent.role} · ${agent.queue} · ${agent.location}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className={cn("gap-1.5", stateTone[agent.state])}>
              <span className="size-1.5 rounded-full bg-current opacity-70" />
              {agent.state}
            </Badge>
            {agent.onCall
              ? interventions.map(({ mode, label, icon: Icon }) => (
                  <Button
                    key={mode}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      start(mode, "Amaka N.", agent.name);
                      setToast(`Intervention “${mode}” started on ${agent.name} in this preview.`);
                    }}
                  >
                    <Icon size={14} /> {label}
                  </Button>
                ))
              : null}
            <Button variant="outline" size="sm" onClick={() => setToast("Message sent in this preview.")}>
              <MessageSquare size={14} /> Message
            </Button>
            <Button
              size="sm"
              onClick={() => setToast("Coaching session scheduled for tomorrow 10:00.")}
            >
              <UserRoundCog size={14} /> Schedule coaching
            </Button>
          </div>
        }
      />

      <div className="flex items-center gap-3 -mt-2">
        <span
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-full font-mono text-sm font-semibold",
            avatarTone[agent.color],
          )}
        >
          {agent.initials}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[
          { value: agent.handledToday, label: "Handled today" },
          { value: agent.avgHandleTime, label: "Avg handle time" },
          { value: `${agent.csat.toFixed(1)} / 5`, label: "CSAT" },
          { value: `${agent.qaScore}%`, label: "QA score" },
          { value: `${agent.firstContactResolution}%`, label: "First-contact resolution" },
          { value: `${agent.adherence}%`, label: "Schedule adherence" },
        ].map((stat) => (
          <Card key={stat.label} className="gap-1 py-4">
            <CardContent>
              <p className="text-lg font-semibold tracking-tight tabular-nums">{stat.value}</p>
              <p className="text-muted-foreground text-xs">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>
              Calls, wrap-ups, QA and coaching from the last 48 hours
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {agent.recentActivity.map((entry) => {
              const { icon: Icon, tone } = kindIcon[entry.kind];
              return (
                <div className="flex gap-3" key={entry.id}>
                  <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg", tone)}>
                    <Icon size={12} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {entry.title}{" "}
                      <span className="text-muted-foreground ml-1 text-xs font-normal">
                        {entry.time}
                      </span>
                    </p>
                    <p className="text-muted-foreground text-xs">{entry.detail}</p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <span className="bg-muted text-muted-foreground mb-1 grid size-8 place-items-center rounded-lg">
                <UserRoundCog size={16} />
              </span>
              <CardTitle className="text-base">Contact &amp; schedule</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              {(
                [
                  ["Email", agent.email],
                  ["Phone", agent.phone],
                  ["Location", agent.location],
                  ["Timezone", agent.timezone],
                  ["Shift", agent.shift],
                  ["Joined", agent.joined],
                ] as const
              ).map(([label, value]) => (
                <div className="flex items-start justify-between gap-3" key={label}>
                  <span className="text-muted-foreground shrink-0">{label}</span>
                  <span className="truncate text-right font-medium">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <span className="bg-muted text-muted-foreground mb-1 grid size-8 place-items-center rounded-lg">
                <ShieldCheck size={16} />
              </span>
              <CardTitle className="text-base">Skills &amp; channels</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ChipGroup label="Skills" items={agent.skills} />
              <ChipGroup label="Channels" items={agent.channels} />
              <ChipGroup label="Languages" items={agent.languages} />
            </CardContent>
          </Card>
        </aside>
      </div>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}

function ChipGroup({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <p className="text-muted-foreground mb-1.5 text-xs font-medium">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <Badge key={item} variant="secondary" className="rounded-md font-normal">
            {item}
          </Badge>
        ))}
      </div>
    </div>
  );
}
