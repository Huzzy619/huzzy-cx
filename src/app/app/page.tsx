"use client";

import { FleetHome } from "@/components/fleet/fleet-home";
import {
  ArrowRight,
  Bot,
  Megaphone,
  Phone,
  PhoneCall,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { OnboardingJourney, type OnboardingStep } from "@/components/console/onboarding-journey";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { tenantPage } from "@/lib/api";
import { formatDateTime, humanize } from "@/lib/format";
import { CHANNEL_LABEL, loadInteractionsWithTotal, type InteractionRow } from "@/lib/interactions";
import { overviewActions } from "@/lib/overview-actions";
import type { Persona } from "@/lib/persona";
import { useSessionStore } from "@/stores/session";

type Trunk = {
  id: string;
  did_records?: { voice_agent_version_id?: string | null; workflow_definition_id?: string | null }[];
};
type Agent = { id: string; name: string; status: string };
type Campaign = { id: string; status: string };
type Member = { id: string; status: string };
type Channel = { id: string; status: string; workflow_definition_id?: string | null };

type Setup = {
  agents: Agent[];
  trunks: Trunk[];
  channels: Channel[];
  members: Member[];
  campaigns: Campaign[];
};

const EMPTY_SETUP: Setup = { agents: [], trunks: [], channels: [], members: [], campaigns: [] };

function dismissKey(organisationId: string | undefined) {
  return `kora.onboarding.dismissed.${organisationId ?? "unknown"}`;
}

function isToday(value?: string | null) {
  if (!value) return false;
  const day = new Date(value);
  const now = new Date();
  return (
    day.getFullYear() === now.getFullYear() &&
    day.getMonth() === now.getMonth() &&
    day.getDate() === now.getDate()
  );
}

export default function OverviewPage() {
  const principal = useSessionStore((state) => state.principal);
  const persona: Persona = principal?.persona ?? "unrecognised";
  const isOwner = persona === "owner";
  const firstName = (principal?.fullName || "there").trim().split(/\s+/)[0];

  const [loading, setLoading] = useState(true);
  const [setup, setSetup] = useState<Setup>(EMPTY_SETUP);
  const [rows, setRows] = useState<InteractionRow[]>([]);
  const [total, setTotal] = useState(0);
  const [interactionsError, setInteractionsError] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(dismissKey(principal?.organisationId)) === "1");
    } catch {
      setDismissed(false);
    }
  }, [principal?.organisationId]);

  useEffect(() => {
    let cancelled = false;
    const setupRequests = isOwner
      ? Promise.allSettled([
          tenantPage<Agent>("/voice-agents"),
          tenantPage<Trunk>("/telephony/trunks"),
          tenantPage<Channel>("/messaging/channels"),
          tenantPage<Member>("/organisations/me/users"),
          tenantPage<Campaign>("/campaigns"),
        ])
      : Promise.resolve(null);
    Promise.all([setupRequests, loadInteractionsWithTotal().catch(() => null)]).then(([results, page]) => {
      if (cancelled) return;
      if (results) {
        const value = <T,>(result: PromiseSettledResult<T[]>) =>
          result.status === "fulfilled" ? result.value : [];
        setSetup({
          agents: value(results[0]),
          trunks: value(results[1]),
          channels: value(results[2]),
          members: value(results[3]),
          campaigns: value(results[4]),
        });
      }
      if (page) {
        setRows(page.rows);
        setTotal(page.total);
      } else {
        setInteractionsError(true);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [isOwner]);

  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(dismissKey(principal?.organisationId), "1");
    } catch {
      /* storage unavailable: dismissal lasts for this visit only */
    }
    setDismissed(true);
  }, [principal?.organisationId]);

  const realRows = rows.filter((row) => !row.is_simulation);
  const hasRealTraffic = realRows.length > 0;
  const hasPublishedAgent = setup.agents.some((a) => a.status === "active" || a.status === "published");
  const hasChannel = setup.trunks.length > 0 || setup.channels.some((c) => c.status !== "disabled");
  const hasRoute =
    setup.trunks.some((t) => (t.did_records ?? []).some((d) => d.voice_agent_version_id || d.workflow_definition_id)) ||
    setup.channels.some((c) => c.workflow_definition_id);
  const focusAgent = setup.agents[0];

  const steps: OnboardingStep[] = [
    {
      id: "agent",
      title: "Publish a voice agent",
      description: "Configure an assistant and publish it so it can take conversations.",
      href: focusAgent ? `/app/designer/voice-agents/${focusAgent.id}` : "/app/designer/voice-agents",
      done: hasPublishedAgent,
      icon: Bot,
    },
    {
      id: "channel",
      title: "Connect a channel",
      description: "Attach a phone number (SIP trunk or Twilio) or a WhatsApp number.",
      href: "/app/settings/telephony",
      done: hasChannel,
      icon: PhoneCall,
    },
    {
      id: "route",
      title: "Choose who answers",
      description: "Assign your published voice agent to the number or channel so conversations are picked up.",
      note: hasChannel && !hasPublishedAgent ? "Publish a voice agent first." : undefined,
      href: "/app/settings/telephony",
      done: hasRoute,
      icon: Phone,
    },
    {
      id: "team",
      title: "Invite the team",
      description: "Bring in agents and supervisors for escalations, approvals and quality reviews.",
      note: "The Free plan includes 1 seat. Upgrade in Billing to invite teammates.",
      href: "/app/settings/team",
      done: setup.members.length > 1,
      icon: UserPlus,
      optional: true,
    },
    {
      id: "campaign",
      title: "Create a campaign",
      description: "Launch an outbound calling programme.",
      href: setup.campaigns.length ? "/app/designer/campaigns" : "/app/designer/campaigns/new",
      done: setup.campaigns.length > 0,
      icon: Megaphone,
      optional: true,
    },
  ];
  const requiredDone = steps.filter((s) => !s.optional).every((s) => s.done);
  const showChecklist = isOwner && !requiredDone && !hasRealTraffic && !dismissed;

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title={`Welcome, ${firstName}`} />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (showChecklist) {
    return (
      <div className="space-y-6">
        <PageHeader title={`Welcome, ${firstName}`} description="Finish the required steps once. After that, this page becomes your daily operations view." />
        <OnboardingJourney
          title="Get your first agent answering"
          description="Publish a voice agent, connect a channel, and choose who answers it. Team and campaigns are optional."
          steps={steps}
          onDismiss={dismiss}
        />
      </div>
    );
  }

  const todayCount = realRows.filter((row) => isToday(row.started_at)).length;
  // The list holds the newest 100 (simulations included). If the oldest of them that has a start time is
  // still from today, older rows not loaded may be from today too, so the count is a minimum.
  const startedRows = rows.filter((row) => row.started_at);
  const oldestStarted = startedRows[startedRows.length - 1]?.started_at;
  const mayBeMore = rows.length < total && (oldestStarted ? isToday(oldestStarted) : true);
  const todayLabel = mayBeMore ? `${todayCount}+` : String(todayCount);
  // History lives on the desk routes; personas without the desk use Activity (open to every console persona).
  // History and Activity became one list (IA-31), open to every console persona.
  const historyHref = "/app/interactions";
  const recent = realRows.slice(0, 5);
  const remaining = isOwner ? steps.filter((s) => !s.done) : [];
  const { primary, secondary } = overviewActions(persona);
  // The fleet home needs analytics access (owner, admin, designer mode); agents keep their own view.
  const canSeeFleet = persona === "owner" || persona === "admin" || persona === "designer";

  return (
    <div className="space-y-6" data-cy="overview">
      <PageHeader
        title={`Welcome, ${firstName}`}
        actions={
          <div className="flex gap-2">
            {secondary ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={secondary.href}>{secondary.label}</Link>
              </Button>
            ) : null}
            <Button variant="brand" size="sm" asChild data-cy="overview-primary-cta">
              <Link href={primary.href}>{primary.label}</Link>
            </Button>
          </div>
        }
      />

      {canSeeFleet ? <FleetHome /> : null}

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_2fr]">
        <Card>
          <CardHeader>
            <CardDescription>Conversations today</CardDescription>
            <CardTitle className="text-3xl tabular-nums" data-cy="overview-today-count">
              {interactionsError ? "—" : todayLabel}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            {interactionsError ? "Couldn’t load conversations. Refresh to try again." : "Real conversations only; simulation tests are excluded."}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent conversations</CardTitle>
            <CardDescription>The latest real conversations in this workspace.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm" data-cy="overview-recent">
            {interactionsError ? (
              <p className="text-muted-foreground">Couldn’t load conversations.</p>
            ) : recent.length === 0 ? (
              <p className="text-muted-foreground">
                No real conversations yet. They appear here as soon as your agent answers one.
              </p>
            ) : (
              <ul className="divide-y">
                {recent.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={`/app/interactions/${row.id}`}
                      className="hover:bg-muted/50 flex items-center justify-between gap-3 px-1 py-2.5"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{row.customer?.display_name || "Unknown caller"}</span>
                        <span className="text-muted-foreground text-xs">
                          {CHANNEL_LABEL[row.channel] ?? humanize(row.channel)}
                          {row.started_at ? ` · ${formatDateTime(row.started_at)}` : ""}
                        </span>
                      </span>
                      <Badge variant="outline">{row.disposition_code ? humanize(row.disposition_code) : humanize(row.status)}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link className="text-brand-text mt-3 inline-flex items-center gap-1 font-medium hover:underline" href={historyHref}>
              Open history <ArrowRight size={14} />
            </Link>
          </CardContent>
        </Card>
      </section>

      {remaining.length ? (
        <Card data-cy="overview-recommended">
          <CardHeader>
            <CardTitle>Recommended next</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {remaining.map((step) => (
              <Link key={step.id} href={step.href} className="hover:bg-muted/50 flex items-center justify-between rounded-lg border px-3 py-2">
                <span>
                  {step.title}
                  {step.optional ? <span className="text-muted-foreground ml-2 text-xs">Optional</span> : null}
                </span>
                <ArrowRight size={14} />
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
