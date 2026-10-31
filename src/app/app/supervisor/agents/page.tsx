"use client";

import { Eye, Headphones, Mic, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { agentRows } from "@/lib/supervisor-data";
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

const interventions: { mode: InterventionMode; label: string; icon: typeof Eye }[] = [
  { mode: "monitor", label: "Monitor", icon: Eye },
  { mode: "whisper", label: "Whisper", icon: Mic },
  { mode: "barge", label: "Barge", icon: Headphones },
  { mode: "takeover", label: "Take over", icon: ShieldCheck },
];

export default function AgentsPage() {
  const { mode, agentName, supervisor, start, stop } = useInterventionStore();
  const [toast, setToast] = useState("");

  function begin(name: string, intervention: InterventionMode) {
    start(intervention, supervisor, name);
    setToast(`Intervention “${intervention}” started on ${name} in this preview.`);
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Agent roster"
        description="Live presence and coaching tools for every agent on shift."
      />

      {mode ? (
        <div className="border-brand/30 bg-brand/5 text-foreground flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm">
          <ShieldCheck size={15} className="text-brand shrink-0" />
          <span className="flex-1">
            Intervention active: <b>{mode}</b> on <b>{agentName}</b>.
          </span>
          <Button variant="outline" size="sm" onClick={stop}>
            <X size={13} /> End intervention
          </Button>
        </div>
      ) : null}

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Queue</TableHead>
                <TableHead>AHT</TableHead>
                <TableHead>Adherence</TableHead>
                <TableHead>Coach</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agentRows.map((agent) => (
                <TableRow key={agent.id}>
                  <TableCell>
                    <Link
                      href={`/app/supervisor/agents/${agent.id}`}
                      className="flex items-center gap-2.5 hover:opacity-90"
                    >
                      <span
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold",
                          avatarTone[agent.color],
                        )}
                      >
                        {agent.initials}
                      </span>
                      <span>
                        <span className="block font-medium">{agent.name}</span>
                        <span className="text-muted-foreground block text-xs">
                          {agent.id.toUpperCase()}
                        </span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn("gap-1.5 capitalize", stateTone[agent.state])}
                    >
                      <span className="size-1.5 rounded-full bg-current opacity-70" />
                      {agent.state}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{agent.queue}</TableCell>
                  <TableCell className="tabular-nums">{agent.handlingTime}</TableCell>
                  <TableCell>
                    <div className="flex min-w-[100px] items-center gap-2">
                      <div className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
                        <div
                          className="bg-brand h-full rounded-full"
                          style={{ width: `${agent.adherence}%` }}
                        />
                      </div>
                      <span className="text-xs tabular-nums">{agent.adherence}%</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {agent.onCall ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm">
                            Coach
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {interventions.map(({ mode: interventionMode, label, icon: Icon }) => (
                            <DropdownMenuItem
                              key={interventionMode}
                              onClick={() => begin(agent.name, interventionMode)}
                            >
                              <Icon size={13} /> {label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <span className="text-muted-foreground text-xs">No live call</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="text-muted-foreground border-t py-3 text-xs">
          Interventions apply to live calls only and are illustrative in this preview.
        </CardFooter>
      </Card>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
