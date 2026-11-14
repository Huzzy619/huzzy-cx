"use client";

import { ArrowRight, Bot, Clock3, Phone, Plus, Users } from "lucide-react";
import Link from "next/link";

import { MetricCard } from "@/components/metric-card";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useSessionStore } from "@/stores/session";

export default function OverviewPage() {
  const principal = useSessionStore((state) => state.principal);
  const firstName = (principal?.fullName || "there").trim().split(/\s+/)[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${firstName}`}
        description="Live workspace overview. Metrics stay at zero until interactions land."
        actions={
          <Button variant="brand" size="sm" asChild>
            <Link href="/app/designer/voice-agents">
              <Plus size={16} /> New voice agent
            </Link>
          </Button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Operational metrics">
        <MetricCard label="Interactions today" value="0" detail="No traffic yet" icon={Phone} />
        <MetricCard label="Avg. response time" value="—" detail="Waiting on first call" icon={Clock3} tone="green" />
        <MetricCard label="Agent resolution rate" value="—" detail="No completed interactions" icon={Bot} tone="blue" />
        <MetricCard label="Escalation rate" value="—" detail="No escalations yet" icon={Users} tone="violet" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Get the desk ready</CardTitle>
            <CardDescription>Suggested next steps for a new workspace.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Link className="text-brand flex items-center gap-2 font-medium hover:underline" href="/app/settings/contact-centres">
              Review contact centres & queues <ArrowRight size={14} />
            </Link>
            <Link className="text-brand flex items-center gap-2 font-medium hover:underline" href="/app/settings/telephony">
              Connect a SIP trunk <ArrowRight size={14} />
            </Link>
            <Link className="text-brand flex items-center gap-2 font-medium hover:underline" href="/app/settings/team">
              Invite agents and supervisors <ArrowRight size={14} />
            </Link>
            <Link className="text-brand flex items-center gap-2 font-medium hover:underline" href="/app/designer/voice-agents">
              Publish a voice agent <ArrowRight size={14} />
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent interactions</CardTitle>
            <CardDescription>Completions and escalations from this organisation.</CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            No interactions yet.{" "}
            <Link className="text-brand font-medium hover:underline" href="/app/workspace/history">
              Open history
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
