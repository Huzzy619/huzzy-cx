"use client";

import {
  ArrowRight,
  Bot,
  Clock3,
  Headphones,
  Megaphone,
  Phone,
  PhoneCall,
  Plus,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { OnboardingJourney } from "@/components/console/onboarding-journey";
import { MetricCard } from "@/components/metric-card";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { tenantPage } from "@/lib/api";
import { useSessionStore } from "@/stores/session";

type Centre = { id: string; name: string };
type Trunk = { id: string; name: string; status: string; did_records?: { voice_agent_version_id?: string | null; workflow_definition_id?: string | null }[] };
type Agent = { id: string; name: string; status: string };
type Campaign = { id: string; name: string; status: string };
type Member = { id: string; status: string };

export default function OverviewPage() {
  const principal = useSessionStore((state) => state.principal);
  const firstName = (principal?.fullName || "there").trim().split(/\s+/)[0];

  const [loading, setLoading] = useState(true);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [trunks, setTrunks] = useState<Trunk[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      tenantPage<Centre>("/contact-centres"),
      tenantPage<Trunk>("/telephony/trunks"),
      tenantPage<Member>("/organisations/me/users"),
      tenantPage<Agent>("/voice-agents"),
      tenantPage<Campaign>("/campaigns"),
    ]).then((results) => {
      if (cancelled) return;
      const value = <T,>(result: PromiseSettledResult<T[]>) =>
        result.status === "fulfilled" ? result.value : [];
      setCentres(value(results[0]));
      setTrunks(value(results[1]));
      setMembers(value(results[2]));
      setAgents(value(results[3]));
      setCampaigns(value(results[4]));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const hasCentre = centres.length > 0;
  const hasTrunk = trunks.length > 0;
  const hasTeam = members.length > 1;
  const hasRoutedNumber = trunks.some((trunk) => (trunk.did_records ?? []).some((did) => did.voice_agent_version_id || did.workflow_definition_id));
  const hasPublishedAgent = agents.some(
    (agent) => agent.status === "active" || agent.status === "published",
  );
  const hasCampaign = campaigns.length > 0;
  const setupComplete =
    hasCentre && hasTrunk && hasRoutedNumber && hasTeam && hasPublishedAgent && hasCampaign;

  const focusAgent = agents[0];
  const focusCampaign = campaigns[0];

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title={`Welcome, ${firstName}`} description="Loading your workspace…" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!setupComplete) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome, ${firstName}`}
          description="Finish the essentials once. After that, this page becomes your daily operations view."
        />
        <OnboardingJourney
          title="Get the desk ready"
          description="Connect channels, invite people, and publish your first voice agent so outbound and inbound work can start."
          steps={[
            {
              id: "centre",
              title: "Add a contact centre",
              description: "Group queues, trunks, and agents for a site.",
              href: "/app/settings/contact-centres",
              done: hasCentre,
              icon: Headphones,
            },
            {
              id: "telephony",
              title: "Connect telephony",
              description: "Attach a SIP trunk or Twilio numbers.",
              href: "/app/settings/telephony",
              done: hasTrunk,
              icon: PhoneCall,
            },
            {
              id: "route",
              title: "Choose who answers your number",
              description: "Assign a published voice agent to the number so incoming calls are picked up.",
              note: hasTrunk && !hasPublishedAgent ? "Publish a voice agent first." : undefined,
              href: "/app/settings/telephony",
              done: hasRoutedNumber,
              icon: Phone,
            },
            {
              id: "team",
              title: "Invite the team",
              description: "Bring in agents and supervisors. Supervisors approve refunds and review quality.",
              note: "The Free plan includes 1 seat. Upgrade in Billing to invite teammates.",
              href: "/app/settings/team",
              done: hasTeam,
              icon: UserPlus,
            },
            {
              id: "agent",
              title: "Publish a voice agent",
              description: "Configure and activate an assistant that can take calls.",
              href: focusAgent
                ? `/app/designer/voice-agents/${focusAgent.id}`
                : "/app/designer/voice-agents",
              done: hasPublishedAgent,
              icon: Bot,
            },
            {
              id: "campaign",
              title: "Create a campaign",
              description: "Launch an outbound calling programme.",
              href: hasCampaign
                ? "/app/designer/campaigns"
                : "/app/designer/campaigns/new",
              done: hasCampaign,
              icon: Megaphone,
            },
          ]}
        />
      </div>
    );
  }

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
        <MetricCard
          label="Avg. response time"
          value="—"
          detail="Waiting on first call"
          icon={Clock3}
          tone="green"
        />
        <MetricCard
          label="Agent resolution rate"
          value="—"
          detail="No completed interactions"
          icon={Bot}
          tone="blue"
        />
        <MetricCard
          label="Escalation rate"
          value="—"
          detail="No escalations yet"
          icon={Users}
          tone="violet"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>In focus</CardTitle>
            <CardDescription>Latest agent and campaign ready for work.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {focusAgent ? (
              <Link
                href={`/app/designer/voice-agents/${focusAgent.id}`}
                className="hover:bg-muted/50 flex items-center justify-between gap-3 rounded-xl border px-3 py-3"
              >
                <span className="min-w-0">
                  <span className="block font-medium">{focusAgent.name}</span>
                  <span className="text-muted-foreground text-xs">Voice agent</span>
                </span>
                <Badge variant="outline">{focusAgent.status}</Badge>
              </Link>
            ) : null}
            {focusCampaign ? (
              <Link
                href={`/app/designer/campaigns/${focusCampaign.id}`}
                className="hover:bg-muted/50 flex items-center justify-between gap-3 rounded-xl border px-3 py-3"
              >
                <span className="min-w-0">
                  <span className="block font-medium">{focusCampaign.name}</span>
                  <span className="text-muted-foreground text-xs">Campaign</span>
                </span>
                <Badge variant="outline">{focusCampaign.status}</Badge>
              </Link>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent interactions</CardTitle>
            <CardDescription>Completions and escalations from this organisation.</CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            No interactions yet.{" "}
            <Link className="text-brand inline-flex items-center gap-1 font-medium hover:underline" href="/app/workspace/history">
              Open history <ArrowRight size={14} />
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
