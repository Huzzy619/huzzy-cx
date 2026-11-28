"use client";

import { formatDateTime, humanize } from "@/lib/format";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { AudienceContacts } from "@/components/campaign/audience-contacts";
import { AudienceImport } from "@/components/campaign/audience-import";
import { ContactDrawer, ContactsTable, DispositionList, FunnelChart, type Funnel } from "@/components/campaign/results";
import { FormSection } from "@/components/console/form-section";
import { StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { onReconnect, subscribe } from "@/lib/realtime";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RoutingDialog, type RoutingChoice } from "@/components/routing-dialog";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";
import { Phone } from "lucide-react";

type Campaign = {
  id: string;
  name: string;
  status: string;
  purpose: string;
  description: string;
  voice_agent_id: string | null;
  voice_agent_version_id: string | null;
  workflow_definition_id?: string | null;
  scheduled_start: string | null;
  scheduled_end: string | null;
  contact_hours_start: string;
  contact_hours_end: string;
  attempt_cap: number;
  estimated_minutes_per_attempt: number;
  max_calls_per_minute: number;
  max_concurrent_calls: number;
};
type Estimate = {
  eligible_contacts: number;
  total_contacts: number;
  minutes_per_attempt: number;
  attempt_cap: number;
  credits_per_connected_minute: number;
  naira_per_credit: string;
  expected_credits: number;
  ceiling_credits: number;
  expected_ngn: string;
  ceiling_ngn: string;
  contact_hours_start: string;
  contact_hours_end: string;
  max_calls_per_minute: number;
  max_concurrent_calls: number;
  windows: { time_zone: string; contacts: number; local_time: string | null; in_window: boolean }[];
  pricing_note: string;
};
type Contact = {
  id: string;
  audience_id: string | null;
  attributes?: Record<string, string> | null;
  phone_number: string;
  consent_ref: string;
  consent_at: string | null;
  consent_purpose: string;
  time_zone: string;
  status: string;
  attempt_count: number;
  next_available_at: string | null;
  finished_reason: string;
};
type Attempt = {
  id: string;
  campaign_contact_id: string | null;
  provider_call_id: string;
  status: string;
  attempt_number: number;
  error_code: string;
  error_message: string;
  connected_at: string | null;
  ended_at: string | null;
  created_at: string;
};
type Audience = {
  id: string;
  name: string;
  status: string;
  consent_attested: boolean;
  consent_attested_by_id: string | null;
  consent_attested_at: string | null;
  total_contacts: number;
  invalid_contacts: number;
  source_reference: string;
};
type ReviewCheck = {
  code: string;
  label: string;
  passed: boolean;
  blocking: boolean;
  message: string;
  affected_contacts: number;
};
type Preview = {
  can_approve: boolean;
  total_contacts: number;
  eligible_contacts: number;
  blocked_contacts: number;
  invalid_contacts: number;
  checks: ReviewCheck[];
  expected_charge_credits: number;
  retry_ceiling_credits: number;
  rate_credits_per_connected_minute: number;
  estimated_minutes_per_attempt: number;
  pricing_status: "provisional";
  pricing_note: string;
};
type Action = "approve" | "schedule" | "start" | "pause" | "resume" | "cancel";

const actionCopy: Record<Action, {
  title: string;
  description: string;
  consequence: string;
  confirmLabel: string;
}> = {
  approve: {
    title: "Approve this campaign?",
    description: "Approval records the compliance review and makes this draft eligible for scheduling.",
    consequence: "Approval does not place calls. Blocked contacts remain excluded by the per-contact dialing checks.",
    confirmLabel: "Approve campaign",
  },
  schedule: {
    title: "Save this schedule?",
    description: "Scheduling records the campaign run window.",
    consequence: "Scheduling does not place calls. The campaign must still be explicitly started.",
    confirmLabel: "Save schedule",
  },
  start: {
    title: "Start this campaign?",
    description: "Starting an approved campaign can begin placing outbound calls to eligible staged contacts.",
    consequence: "Calls may begin immediately within each contact's configured local time window. This is a live action, not a preview.",
    confirmLabel: "Start campaign",
  },
  pause: {
    title: "Pause this campaign?",
    description: "Pausing stops the campaign from starting new calls.",
    consequence: "Calls already in progress may continue and will still need their outcomes reconciled.",
    confirmLabel: "Pause campaign",
  },
  resume: {
    title: "Resume this campaign?",
    description: "Resuming can restart outbound attempts for eligible contacts.",
    consequence: "New calls may begin immediately within the configured schedule and each contact's local time window.",
    confirmLabel: "Resume campaign",
  },
  cancel: {
    title: "Cancel this campaign?",
    description: "Cancellation is a terminal campaign state.",
    consequence: "No further attempts will be started. Calls already in progress may continue and will still need their outcomes reconciled.",
    confirmLabel: "Cancel campaign",
  },
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : formatDateTime(date);
}


const TABS = ["setup", "audience", "review", "results"] as const;
type Tab = (typeof TABS)[number];

function naira(value: string): string {
  const amount = Number(value);
  return Number.isFinite(amount) ? `₦${amount.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `₦${value}`;
}

/** SPACE-62: the status decides where the designer lands. */
function defaultTab(status: string, contacts: number): Tab {
  if (["running", "paused", "completed", "cancelled"].includes(status)) return "results";
  if (status === "draft" && contacts === 0) return "audience";
  return status === "draft" ? "setup" : "review";
}

export default function CampaignDetailPage() {
  return (
    <Suspense>
      <CampaignDetail />
    </Suspense>
  );
}

function CampaignDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [audiences, setAudiences] = useState<Audience[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [funnel, setFunnel] = useState<Funnel | null>(null);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pickWorkflow, setPickWorkflow] = useState(false);
  const [pendingAction, setPendingAction] = useState<Action | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [toast, setToast] = useState("");
  const [scheduledStart, setScheduledStart] = useState("");
  const [scheduledEnd, setScheduledEnd] = useState("");
  const [limits, setLimits] = useState({ start: "", end: "", rate: "", concurrency: "" });
  const [testPhone, setTestPhone] = useState("");
  const [testResult, setTestResult] = useState("");
  const [drawerContact, setDrawerContact] = useState<string | null>(null);
  const [liveTick, setLiveTick] = useState(0);
  const tabParam = search.get("tab") as Tab | null;

  const load = useCallback(async () => {
    const id = params.id;
    const [row, contactRows, attemptRows, audienceRows, review, cost, results] = await Promise.all([
      tenantApi<Campaign>(`/campaigns/${id}`),
      tenantPage<Contact>(`/campaigns/${id}/contacts`),
      tenantPage<Attempt>(`/campaigns/${id}/attempts`),
      tenantPage<Audience>(`/campaigns/${id}/audiences`),
      tenantApi<Preview>(`/campaigns/${id}/preview`),
      tenantApi<Estimate>(`/campaigns/${id}/estimate`),
      tenantApi<Funnel>(`/campaigns/${id}/funnel`),
    ]);
    setCampaign(row);
    setContacts(contactRows);
    setAttempts(attemptRows);
    setAudiences(audienceRows);
    setPreview(review);
    setEstimate(cost);
    setFunnel(results);
    setLimits({
      start: row.contact_hours_start.slice(0, 5),
      end: row.contact_hours_end.slice(0, 5),
      rate: String(row.max_calls_per_minute),
      concurrency: String(row.max_concurrent_calls),
    });
  }, [params.id]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    load()
      .catch(() => {
        if (!cancelled) setLoadError("Could not load this campaign and its review data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load, loadAttempt]);

  // STUDIO-64: live progress. Frames carry ids; refetch the results (debounced) without a reload.
  const refreshTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const refresh = () => {
      window.clearTimeout(refreshTimer.current);
      refreshTimer.current = window.setTimeout(() => {
        void Promise.all([
          tenantApi<Funnel>(`/campaigns/${params.id}/funnel`).then(setFunnel),
          tenantPage<Contact>(`/campaigns/${params.id}/contacts`).then(setContacts),
          tenantPage<Attempt>(`/campaigns/${params.id}/attempts`).then(setAttempts),
          tenantApi<Campaign>(`/campaigns/${params.id}`).then(setCampaign),
        ])
          .then(() => setLiveTick((tick) => tick + 1))
          .catch(() => undefined);
      }, 300);
    };
    const offCampaign = subscribe("campaign.updated", (payload) => {
      if (payload.campaign_id === params.id) refresh();
    });
    const offInteraction = subscribe("interaction.updated", refresh);
    const offReconnect = onReconnect(refresh);
    return () => {
      offCampaign();
      offInteraction();
      offReconnect();
      window.clearTimeout(refreshTimer.current);
    };
  }, [params.id]);

  function setTab(next: string) {
    const query = new URLSearchParams(search.toString());
    query.set("tab", next);
    router.replace(`${pathname}?${query.toString()}`, { scroll: false });
  }

  async function reloadAfter(message: string) {
    setToast(message);
    try {
      await load();
    } catch {
      setLoadError("The change was saved, but the latest campaign data could not be loaded.");
    }
  }

  async function patchOrchestration(body: object, message: string) {
    setBusy(true);
    setError("");
    try {
      setCampaign(await tenantApi<Campaign>(`/campaigns/${params.id}/orchestration`, { method: "PATCH", body: JSON.stringify(body) }));
      setToast(message);
      setPickWorkflow(false);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not change the orchestration.");
    } finally {
      setBusy(false);
    }
  }

  async function saveLimits() {
    setBusy(true);
    setError("");
    try {
      await tenantApi<Campaign>(`/campaigns/${params.id}/limits`, {
        method: "PATCH",
        body: JSON.stringify({
          contact_hours_start: `${limits.start}:00`,
          contact_hours_end: `${limits.end}:00`,
          max_calls_per_minute: Number(limits.rate),
          max_concurrent_calls: Number(limits.concurrency),
        }),
      });
      await reloadAfter("Contact hours and limits saved.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save the limits.");
    } finally {
      setBusy(false);
    }
  }

  async function testCall() {
    setBusy(true);
    setTestResult("");
    try {
      const result = await tenantApi<{ status: string; phone_number: string; error: string }>(`/campaigns/${params.id}/test-call`, {
        method: "POST",
        body: JSON.stringify({ phone_number: testPhone }),
      });
      setTestResult(
        result.status === "dialing"
          ? `Calling ${result.phone_number} now with this campaign’s agent. It isn’t counted in results.`
          : `The call could not be placed (${humanize(result.status)})${result.error ? `: ${result.error}` : "."}`,
      );
    } catch (caught) {
      setTestResult(caught instanceof ApiError ? caught.message : "Could not place the test call.");
    } finally {
      setBusy(false);
    }
  }

  async function command(action: Action) {
    setError("");
    setBusy(true);
    try {
      let body: string | undefined;
      if (action === "pause") body = JSON.stringify({ reason: "" });
      if (action === "schedule") {
        body = JSON.stringify({
          scheduled_start: scheduledStart ? new Date(scheduledStart).toISOString() : null,
          scheduled_end: scheduledEnd ? new Date(scheduledEnd).toISOString() : null,
        });
      }
      setCampaign(await tenantApi<Campaign>(`/campaigns/${params.id}/${action}`, { method: "POST", body }));
      const done: Record<Action, string> = { approve: "approved", schedule: "scheduled", start: "started", pause: "paused", resume: "resumed", cancel: "cancelled" };
      setPendingAction(null);
      await reloadAfter(`Campaign ${done[action]}.`);
      if (action === "start") setTab("results");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The campaign command failed.");
      try {
        await load();
      } catch {
        setLoadError("The command outcome could not be verified because the campaign status could not be refreshed. Refresh before retrying.");
      }
    } finally {
      setBusy(false);
    }
  }

  const status = campaign?.status ?? "";
  const canStart = status === "approved" || status === "scheduled";
  const canCancel = Boolean(campaign) && status !== "completed" && status !== "cancelled";
  const canImport = status === "draft" || status === "approved";
  const canSchedule = status === "approved" || status === "scheduled";
  const canEditLimits = ["draft", "approved", "scheduled", "paused"].includes(status);
  const confirmation = pendingAction ? actionCopy[pendingAction] : null;
  const tab: Tab = tabParam && TABS.includes(tabParam) ? tabParam : campaign ? defaultTab(status, contacts.length) : "setup";
  const contactWindow = estimate ? `${estimate.contact_hours_start}–${estimate.contact_hours_end} in each contact’s local time` : "";

  const runControls = campaign ? (
    <div className="flex flex-wrap items-center gap-2" data-cy="run-controls">
      <StatusBadge status={status} />
      {canStart ? (
        <Button size="sm" variant="brand" data-cy="campaign-start" disabled={busy || !preview?.can_approve} onClick={() => setPendingAction("start")}>
          Start
        </Button>
      ) : null}
      {status === "running" ? (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => setPendingAction("pause")}>
          Pause
        </Button>
      ) : null}
      {status === "paused" ? (
        <Button size="sm" variant="outline" disabled={busy || !preview?.can_approve} onClick={() => setPendingAction("resume")}>
          Resume
        </Button>
      ) : null}
      {canCancel ? (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => setPendingAction("cancel")}>
          Cancel
        </Button>
      ) : null}
    </div>
  ) : null;

  return (
    <main className="space-y-6">
      <PageHeader
        title={campaign?.name ?? "Campaign"}
        eyebrow="Build & manage"
        description="Set up, load an audience, review cost and compliance, then follow results live."
        actions={runControls}
      />
      {loading ? (
        <p role="status" className="text-muted-foreground text-sm">
          Loading campaign…
        </p>
      ) : null}
      {loadError ? (
        <div role="alert" className="space-y-2 text-sm text-critical">
          <p>{loadError}</p>
          <Button variant="outline" size="sm" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
            Retry
          </Button>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-critical">
          {error}
        </p>
      ) : null}
      {!preview?.can_approve && (canStart || status === "paused") ? (
        <p role="status" className="text-muted-foreground text-sm">
          Start and resume stay disabled until the campaign-level checks pass and at least one contact is eligible. See Review &amp; schedule.
        </p>
      ) : null}

      {!loading && !loadError && campaign ? (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList data-cy="campaign-tabs">
            <TabsTrigger value="setup" data-cy="tab-setup">Setup</TabsTrigger>
            <TabsTrigger value="audience" data-cy="tab-audience">Audience</TabsTrigger>
            <TabsTrigger value="review" data-cy="tab-review">Review &amp; schedule</TabsTrigger>
            <TabsTrigger value="results" data-cy="tab-results">Results</TabsTrigger>
          </TabsList>

          <TabsContent value="setup" className="space-y-6 pt-4">
            <FormSection id="sec-configuration" title="Campaign configuration" description="Contact hours apply in each contact's IANA time zone.">
              <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground">Purpose</dt>
                  <dd>{humanize(campaign.purpose)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Pinned voice agent version</dt>
                  <dd>{campaign.voice_agent_version_id ?? "Missing"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Orchestration</dt>
                  <dd>{campaign.workflow_definition_id ? `Workflow ${campaign.workflow_definition_id}` : "Simple (agent-direct)"}</dd>
                </div>
                <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3">
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => void patchOrchestration({ clear_workflow: true }, "Campaign uses the simple agent-direct path.")}>
                    Use the agent only
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => setPickWorkflow(true)}>
                    Choose a workflow…
                  </Button>
                </div>
                <div>
                  <dt className="text-muted-foreground">Maximum attempts</dt>
                  <dd>{campaign.attempt_cap}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Planning duration</dt>
                  <dd>{campaign.estimated_minutes_per_attempt} minutes per attempt</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Scheduled window</dt>
                  <dd>
                    {formatDate(campaign.scheduled_start)} – {formatDate(campaign.scheduled_end)}
                  </dd>
                </div>
              </dl>
            </FormSection>
          </TabsContent>

          <TabsContent value="audience" className="space-y-6 pt-4">
            <FormSection id="sec-audience" title="Import contacts" description="Upload a CSV and check it. Only valid rows are imported; rejected rows can be downloaded with their reasons.">
              {canImport ? (
                <AudienceImport campaignId={campaign.id} defaultTimeZone="Africa/Lagos" onImported={(message) => void reloadAfter(message)} />
              ) : (
                <p className="text-muted-foreground text-sm">Audience imports are locked while this campaign is {humanize(status).toLowerCase()}.</p>
              )}
            </FormSection>
            <FormSection id="sec-audience-contacts" title="Contacts" description="Everyone this campaign will call. Add one person without a CSV.">
              <AudienceContacts
                campaignId={campaign.id}
                contacts={contacts}
                audienceNames={Object.fromEntries(audiences.map((audience) => [audience.id, audience.name]))}
                editable={canImport}
                lockedReason={`Contacts can’t be changed while this campaign is ${humanize(status).toLowerCase()}.`}
                defaultTimeZone="Africa/Lagos"
                onAdded={(contact) => {
                  setContacts((current) => [...current.filter((row) => row.id !== contact.id), contact as Contact]);
                  void reloadAfter(`Added ${contact.phone_number} to this campaign.`);
                }}
                onRemoved={(contact) => {
                  setContacts((current) => current.filter((row) => row.id !== contact.id));
                  void reloadAfter(`Removed ${contact.phone_number} from this campaign.`);
                }}
              />
            </FormSection>
            <FormSection id="sec-audiences" title="Staged audiences" description="Each CSV import is one audience; contacts added by hand share one.">
              {audiences.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Audience</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Accepted</TableHead>
                      <TableHead>Rejected</TableHead>
                      <TableHead>Attested</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {audiences.map((audience) => (
                      <TableRow key={audience.id} data-cy="audience-row">
                        <TableCell>{audience.name}</TableCell>
                        <TableCell>{audience.source_reference || "—"}</TableCell>
                        <TableCell>{audience.total_contacts}</TableCell>
                        <TableCell>{audience.invalid_contacts}</TableCell>
                        <TableCell>{audience.consent_attested ? `Yes · ${formatDate(audience.consent_attested_at)}` : "No"}</TableCell>
                        <TableCell>{humanize(audience.status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-muted-foreground text-sm">No audiences staged.</p>
              )}
            </FormSection>
          </TabsContent>

          <TabsContent value="review" className="space-y-6 pt-4">
            {estimate ? (
              <FormSection id="sec-estimate" title="Estimated cost" description="Provisional: built from the per-minute rate and the planning duration. Nothing is reserved or charged.">
                <div className="grid gap-3 sm:grid-cols-2" data-cy="campaign-estimate">
                  <div className="bg-muted rounded-xl p-3 text-sm">
                    <p className="text-muted-foreground text-xs">Expected (every eligible contact connects once)</p>
                    <p className="text-metric font-semibold tabular-nums" data-cy="estimate-credits">
                      {estimate.expected_credits.toLocaleString()} credits
                    </p>
                    <p className="font-medium" data-cy="estimate-ngn">
                      ≈ {naira(estimate.expected_ngn)}
                    </p>
                  </div>
                  <div className="bg-muted rounded-xl p-3 text-sm">
                    <p className="text-muted-foreground text-xs">Ceiling (every contact uses all {estimate.attempt_cap} attempts)</p>
                    <p className="text-metric font-semibold tabular-nums">{estimate.ceiling_credits.toLocaleString()} credits</p>
                    <p className="font-medium">≈ {naira(estimate.ceiling_ngn)}</p>
                  </div>
                </div>
                <p role="note" className="text-muted-foreground text-xs">
                  {estimate.eligible_contacts} eligible contact(s) × {estimate.minutes_per_attempt} min × {estimate.credits_per_connected_minute} credits/min. {estimate.pricing_note}
                </p>
              </FormSection>
            ) : null}

            <FormSection id="sec-window" title="Contact hours and limits" description="Calls are only placed inside these hours in each recipient's own time zone.">
              <div className="grid gap-3 sm:grid-cols-4">
                {(
                  [
                    ["start", "Earliest local time", "time"],
                    ["end", "Latest local time", "time"],
                    ["rate", "Calls per minute", "number"],
                    ["concurrency", "Calls at once", "number"],
                  ] as const
                ).map(([key, label, type]) => (
                  <div key={key} className="space-y-1">
                    <Label htmlFor={`limit-${key}`}>{label}</Label>
                    <Input
                      id={`limit-${key}`}
                      type={type}
                      min={type === "number" ? 1 : undefined}
                      disabled={!canEditLimits}
                      value={limits[key]}
                      onChange={(event) => setLimits((current) => ({ ...current, [key]: event.target.value }))}
                    />
                  </div>
                ))}
              </div>
              {canEditLimits ? (
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void saveLimits()}>
                  Save hours and limits
                </Button>
              ) : null}
              {estimate?.windows.length ? (
                <Table data-cy="zone-windows">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Recipient time zone</TableHead>
                      <TableHead>Pending contacts</TableHead>
                      <TableHead>Local time now</TableHead>
                      <TableHead>Callable now</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {estimate.windows.map((zone) => (
                      <TableRow key={zone.time_zone}>
                        <TableCell>{zone.time_zone}</TableCell>
                        <TableCell>{zone.contacts}</TableCell>
                        <TableCell>{zone.local_time ?? "Invalid zone"}</TableCell>
                        <TableCell>{zone.in_window ? "Yes" : "No, outside hours"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : null}
            </FormSection>

            <FormSection id="sec-test-call" title="Test call to yourself" description="Rings your phone with this campaign's pinned agent before launch. It isn't added to the campaign's attempts or results.">
              <div className="flex flex-wrap items-end gap-2">
                <div className="space-y-1">
                  <Label htmlFor="test-phone">Your phone number</Label>
                  <Input id="test-phone" data-cy="test-call-phone" placeholder="+2348012345678" value={testPhone} onChange={(event) => setTestPhone(event.target.value)} />
                </div>
                <Button variant="outline" data-cy="test-call" disabled={busy || testPhone.trim().length < 5 || status === "completed" || status === "cancelled"} onClick={() => void testCall()}>
                  <Phone size={13} /> Call me
                </Button>
              </div>
              {testResult ? (
                <p role="status" className="text-sm" data-cy="test-call-result">
                  {testResult}
                </p>
              ) : null}
            </FormSection>

            {preview ? (
              <FormSection id="sec-preview" title="Compliance review" description={`${preview.eligible_contacts} eligible · ${preview.blocked_contacts} blocked · ${preview.invalid_contacts} invalid import row(s)`}>
                <ul className="space-y-2">
                  {preview.checks.map((check) => (
                    <li key={check.code} className="rounded-xl border p-3 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={check.passed ? "outline" : check.blocking ? "destructive" : "secondary"}>
                          {check.passed ? "Passed" : check.blocking ? "Blocked" : "Attention"}
                        </Badge>
                        <span className="font-medium">{check.label}</span>
                        {check.affected_contacts > 0 ? <span className="text-muted-foreground">{check.affected_contacts} affected</span> : null}
                      </div>
                      <p className="text-muted-foreground mt-1">{check.message}</p>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  {status === "draft" ? (
                    <Button disabled={busy || !preview.can_approve} onClick={() => setPendingAction("approve")}>
                      Approve
                    </Button>
                  ) : null}
                  {canSchedule ? (
                    <>
                      <div className="space-y-1">
                        <Label htmlFor="scheduled-start">Start time (optional)</Label>
                        <Input id="scheduled-start" type="datetime-local" value={scheduledStart} onChange={(event) => setScheduledStart(event.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="scheduled-end">End time (optional)</Label>
                        <Input id="scheduled-end" type="datetime-local" value={scheduledEnd} onChange={(event) => setScheduledEnd(event.target.value)} />
                      </div>
                      <div className="flex items-end">
                        <Button variant="outline" disabled={busy} onClick={() => setPendingAction("schedule")}>
                          Save schedule
                        </Button>
                      </div>
                    </>
                  ) : null}
                </div>
              </FormSection>
            ) : null}
          </TabsContent>

          <TabsContent value="results" className="space-y-6 pt-4">
            <FormSection id="sec-funnel" title="Funnel" description="Live: updates as calls progress.">
              {funnel ? <FunnelChart funnel={funnel} /> : <p className="text-muted-foreground text-sm">Results could not be loaded.</p>}
            </FormSection>
            <FormSection id="sec-dispositions" title="Outcomes by disposition">
              {funnel ? <DispositionList funnel={funnel} /> : null}
            </FormSection>
            <FormSection id="sec-contacts" title="Contacts" description="Click a contact to see every attempt and its outcome.">
              <ContactsTable contacts={contacts} attemptCap={campaign.attempt_cap} onOpen={setDrawerContact} />
            </FormSection>
            <FormSection id="sec-attempts" title="Dial attempts">
              {attempts.some((attempt) => attempt.status === "unknown") ? (
                <p role="note" className="text-sm">
                  An unknown provider outcome blocks another attempt until a provider event reconciles it. Do not retry an unresolved call.
                </p>
              ) : null}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Attempt</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Provider call ID</TableHead>
                    <TableHead>Outcome / error</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Connected / ended</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attempts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-muted-foreground">
                        No attempts yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    attempts.map((attempt) => (
                      <TableRow key={attempt.id}>
                        <TableCell>{attempt.attempt_number}</TableCell>
                        <TableCell>{humanize(attempt.status)}</TableCell>
                        <TableCell>{attempt.provider_call_id || "Pending"}</TableCell>
                        <TableCell>{attempt.error_message || attempt.error_code || "—"}</TableCell>
                        <TableCell>{formatDate(attempt.created_at)}</TableCell>
                        <TableCell>
                          {formatDate(attempt.connected_at)} / {formatDate(attempt.ended_at)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </FormSection>
          </TabsContent>
        </Tabs>
      ) : null}

      <ActionDialog
        open={pendingAction !== null && confirmation !== null}
        title={confirmation?.title ?? ""}
        description={confirmation?.description ?? ""}
        consequence={confirmation?.consequence ?? ""}
        confirmLabel={confirmation?.confirmLabel ?? ""}
        destructive={pendingAction === "cancel"}
        confirmDisabled={busy}
        onConfirm={() => {
          if (pendingAction) void command(pendingAction);
        }}
        onClose={() => setPendingAction(null)}
      >
        {pendingAction === "start" && estimate ? (
          // STUDIO-62: who, when and what it should cost, before any call is placed.
          <dl className="space-y-1.5 rounded-lg border p-3 text-sm" data-cy="start-summary">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Contacts to call</dt>
              <dd className="font-medium" data-cy="start-contacts">
                {estimate.eligible_contacts.toLocaleString()}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Window</dt>
              <dd className="text-right font-medium">{contactWindow}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Estimated cost</dt>
              <dd className="text-right font-medium" data-cy="start-cost">
                {estimate.expected_credits.toLocaleString()} credits · ≈ {naira(estimate.expected_ngn)}
              </dd>
            </div>
          </dl>
        ) : null}
      </ActionDialog>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
      <RoutingDialog
        open={pickWorkflow}
        onOpenChange={setPickWorkflow}
        title="Run a workflow for each call"
        description="Pick a published workflow. It runs for every call this campaign places."
        allowAgent={false}
        allowClear={false}
        busy={busy}
        onSave={(choice: RoutingChoice) => {
          if (choice.kind === "workflow") void patchOrchestration({ workflow_definition_id: choice.workflow_definition_id }, "Campaign will use the workflow for each dial.");
        }}
      />
      {campaign ? <ContactDrawer campaignId={campaign.id} contactId={drawerContact} version={liveTick} onClose={() => setDrawerContact(null)} /> : null}
    </main>
  );
}
