import { ArrowUpRight, AudioLines, PhoneCall, Sparkles } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { voiceAgents } from "@/lib/designer-data";
import { cn } from "@/lib/utils";

const statusTone: Record<string, string> = {
  Live: "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  Draft: "border-violet-300 bg-violet-500/10 text-violet-800 dark:text-violet-300",
  Paused: "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300",
};

export default function VoiceAgentsPage() {
  return (
    <main className="space-y-6">
      <PageHeader
        title="Voice agents"
        description="Design the AI voice assistants that greet and route your callers."
        actions={
          <Button asChild>
            <Link href="/app/designer/voice-agents/va-payments">
              <Sparkles size={14} /> Open editor
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {voiceAgents.map((agent) => (
          <Link key={agent.id} href={`/app/designer/voice-agents/${agent.id}`} className="group">
            <Card className="h-full transition-shadow group-hover:shadow-md">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="bg-brand/10 text-brand grid size-9 place-items-center rounded-lg">
                    <AudioLines size={17} />
                  </span>
                  <Badge variant="outline" className={cn(statusTone[agent.status])}>
                    {agent.status}
                  </Badge>
                </div>
                <CardTitle className="mt-2">{agent.name}</CardTitle>
                <CardDescription>{agent.role}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-muted-foreground flex flex-wrap gap-2 text-xs">
                  <span>{agent.voice}</span>
                  <span>·</span>
                  <span>{agent.language}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-lg font-semibold tabular-nums">
                      {agent.calls.toLocaleString()}
                    </p>
                    <p className="text-muted-foreground text-xs">Calls</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold tabular-nums">
                      {agent.status === "Draft" ? "—" : `${agent.resolution}%`}
                    </p>
                    <p className="text-muted-foreground text-xs">AI resolution</p>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="text-muted-foreground text-xs">
                Open editor <ArrowUpRight size={13} className="ml-1 inline" />
              </CardFooter>
            </Card>
          </Link>
        ))}

        <Card className="border-dashed">
          <CardHeader>
            <span className="bg-muted text-muted-foreground grid size-9 place-items-center rounded-lg">
              <PhoneCall size={17} />
            </span>
            <CardTitle className="mt-2">Build a new voice agent</CardTitle>
            <CardDescription>
              Start from a template or blank configuration. Provider credentials are managed in
              settings.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>

      <div className="bg-muted/50 text-muted-foreground flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm">
        <Badge variant="secondary" className="rounded-md text-[10px]">
          Preview configuration
        </Badge>
        <span>Voice agents are illustrative. No telephony provider is connected.</span>
      </div>
    </main>
  );
}
