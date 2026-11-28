"use client";

import { FleetHome } from "@/components/fleet/fleet-home";
import {
  ArrowRight,
  Bot,
  MessageSquareText,
  Megaphone,
  Phone,
  PhoneCall,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { SampleBanner, SampleOffer } from "@/components/activation/sample";
import { WelcomeStep } from "@/components/activation/welcome-step";

import { OnboardingJourney, type OnboardingStep } from "@/components/console/onboarding-journey";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { createFromTemplate, sampleMetrics, sampleSuperseded, saveProfile, showsSample, useOnboardingProfile } from "@/lib/activation";
import { ApiError, tenantPage } from "@/lib/api";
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
  const router = useRouter();
  const { profile, error: profileError, reload: reloadProfile, setProfile } = useOnboardingProfile(isOwner);
  const [talkBusy, setTalkBusy] = useState(false);
  const [talkError, setTalkError] = useState("");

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
      /* storage unavailable: the server copy below still holds it */
    }
    setDismissed(true);
    // FLEET-42: the dismissal follows the owner across devices.
    void saveProfile({ checklist_dismissed: true }).then(setProfile).catch(() => undefined);
  }, [principal?.organisationId, setProfile]);

  // ACT-02: create the template agent (or reuse the first one) and open the studio's Try it panel.
  const talkToAgent = useCallback(async () => {
    setTalkBusy(true);
    setTalkError("");
    try {
      const existing = setup.agents[0];
      const agentId = existing ? existing.id : (await createFromTemplate(profile?.recommended_template || "blank")).agent_id;
      router.push(`/app/designer/voice-agents/${agentId}?try=1`);
    } catch (caught) {
      setTalkError(caught instanceof ApiError ? caught.message : "Could not create your agent.");
      setTalkBusy(false);
    }
  }, [profile?.recommended_template, router, setup.agents]);

  const realRows = rows.filter((row) => !row.is_simulation);
  const hasRealTraffic = realRows.length > 0;
  const hasPublishedAgent = setup.agents.some((a) => a.status === "active" || a.status === "published");
  const hasChannel = setup.trunks.length > 0 || setup.channels.some((c) => c.status !== "disabled");
  const hasRoute =
    setup.trunks.some((t) => (t.did_records ?? []).some((d) => d.voice_agent_version_id || d.workflow_definition_id)) ||
    setup.channels.some((c) => c.workflow_definition_id);
  const focusAgent = setup.agents[0];
  const goal = profile?.goal ?? "";
  const wantsWhatsApp = goal === "whatsapp";

  const talkStep: OnboardingStep = {
    id: "talk",
    title: "Talk to your agent",
    description: focusAgent
      ? "Open your agent and chat with it, or call it from the browser."
      : "We create an agent from a template that fits your answers, then you chat with it or call it from the browser.",
    href: focusAgent ? `/app/designer/voice-agents/${focusAgent.id}?try=1` : "/app/designer/voice-agents/templates",
    done: Boolean(profile?.first_test_at) || hasPublishedAgent,
    icon: MessageSquareText,
    estimate: "~2 min",
    action: () => void talkToAgent(),
    busy: talkBusy,
  };
  const campaignStep: OnboardingStep = {
    id: "campaign",
    title: "Create a campaign",
    description: "Launch an outbound calling programme.",
    href: setup.campaigns.length ? "/app/designer/campaigns" : "/app/designer/campaigns/new",
    done: setup.campaigns.length > 0,
    icon: Megaphone,
    optional: true,
    estimate: "~5 min",
  };

  const steps: OnboardingStep[] = [
    // FLEET-44: the fastest path to value comes before infrastructure.
    talkStep,
    {
      id: "agent",
      title: "Publish your agent",
      description: "Review the prompt and tools, replace or confirm any mock-data tools, then publish.",
      href: focusAgent ? `/app/designer/voice-agents/${focusAgent.id}` : "/app/designer/voice-agents",
      done: hasPublishedAgent,
      icon: Bot,
      estimate: "~3 min",
    },
    // An outbound-first owner sees campaigns next; still optional (FLEET-40).
    ...(goal === "outbound" ? [campaignStep] : []),
    {
      id: "channel",
      title: wantsWhatsApp ? "Connect WhatsApp or a number" : "Connect a channel",
      description: wantsWhatsApp
        ? "Connect a WhatsApp Business number, or a phone number (SIP trunk or Twilio)."
        : "Attach a phone number (SIP trunk or Twilio) or a WhatsApp number.",
      href: wantsWhatsApp ? "/app/settings/messaging" : "/app/settings/telephony",
      done: hasChannel,
      icon: PhoneCall,
      estimate: "~5 min",
    },
    {
      id: "route",
      title: "Choose who answers",
      description: "Assign your published voice agent to the number or channel so conversations are picked up.",
      note: hasChannel && !hasPublishedAgent ? "Publish a voice agent first." : undefined,
      href: "/app/settings/telephony",
      done: hasRoute,
      icon: Phone,
      estimate: "~2 min",
    },
    {
      id: "team",
      title: "Invite the team",
      description: "Bring in agents and supervisors for escalations, approvals and quality reviews.",
      // ACT-40: the seat limit is explained here, on the optional step, never as a blocker.
      note: "The Free plan includes 1 seat. An owner can upgrade in Billing to invite teammates.",
      href: "/app/settings/team",
      done: setup.members.length > 1,
      icon: UserPlus,
      optional: true,
      estimate: "~1 min",
    },
    ...(goal === "outbound" ? [] : [campaignStep]),
  ];
  const requiredDone = steps.filter((s) => !s.optional).every((s) => s.done);
  const serverDismissed = Boolean(profile?.checklist_dismissed);
  const showChecklist = isOwner && !requiredDone && !hasRealTraffic && !dismissed && !serverDismissed;
  // Wait for the profile before choosing between welcome, checklist and fleet (no flash).
  const profilePending = isOwner && !profile && !profileError;
  const showWelcome = showChecklist && profile !== null && !profile.welcomed;
  const sampleOn = isOwner && sampleMetrics(profile);
  const canOfferSample = isOwner && profile !== null && profile.sample_count === 0 && !profile.has_real_conversations && !hasRealTraffic;

  if (loading || profilePending) {
    return (
      <div className="space-y-6">
        <PageHeader title={`Welcome, ${firstName}`} />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (showWelcome) {
    return (
      <div className="space-y-6">
        <PageHeader title={`Welcome, ${firstName}`} />
        <WelcomeStep firstName={firstName} onDone={setProfile} />
      </div>
    );
  }

  if (showChecklist) {
    return (
      <div className="space-y-6">
        <PageHeader title={`Welcome, ${firstName}`} description="Finish the required steps once. After that, this page becomes your daily operations view." />
        {talkError ? (
          <p role="alert" className="text-critical text-sm">
            {talkError}
          </p>
        ) : null}
        <OnboardingJourney
          title="Get your first agent answering"
          description="Talk to your agent first, then publish it, connect a channel and choose who answers. Team and campaigns are optional."
          steps={steps}
          onDismiss={dismiss}
        />
        {!hasPublishedAgent ? <TemplateCard /> : null}
        {showsSample(profile) ? (
          <SampleBanner onRemoved={reloadProfile} autoOff={sampleSuperseded(profile)} />
        ) : canOfferSample ? (
          <SampleOffer onEnabled={reloadProfile} />
        ) : null}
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

      {isOwner && showsSample(profile) ? (
        <SampleBanner onRemoved={reloadProfile} autoOff={sampleSuperseded(profile)} />
      ) : null}
      {isOwner && !hasPublishedAgent ? <TemplateCard /> : null}
      {canSeeFleet ? <FleetHome key={sampleOn ? "sample" : "real"} sample={sampleOn} /> : null}
      {canOfferSample ? <SampleOffer onEnabled={reloadProfile} /> : null}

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

/** ACT-10: offered until the owner has published an agent. */
function TemplateCard() {
  return (
    <Card data-cy="overview-try-template">
      <CardHeader>
        <CardTitle>Try a template agent</CardTitle>
        <CardDescription>
          Card block and unblock, delivery status, appointment booking, order status, or a blank agent. Each comes with five starter test scenarios.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" size="sm" asChild>
          <Link href="/app/designer/voice-agents/templates">
            Browse templates <ArrowRight size={14} />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
