"use client";

import { formatDateTime, humanize } from "@/lib/format";
import { useParams } from "next/navigation";
import { useEffect, useState, type ChangeEvent } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { FormSection } from "@/components/console/form-section";
import { SectionRailLayout } from "@/components/console/section-rail";
import { PageHeader } from "@/components/page-header";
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
import {
  ClipboardList,
  Eye,
  PhoneOutgoing,
  Settings2,
  Users,
  Play,
} from "lucide-react";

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
};
type Contact = {
  id: string;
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
type CsvContact = {
  phone_number: string;
  priority: number;
  consent_ref: string;
  consent_at: string;
  consent_purpose: "service" | "operational" | "collections";
  time_zone: string;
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

function parseAudienceCsv(text: string): CsvContact[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field.replace(/\r$/, ""));
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  if (quoted) throw new Error("The CSV contains an unclosed quoted field.");
  row.push(field.replace(/\r$/, ""));
  if (row.some((cell) => cell.trim())) rows.push(row);
  if (rows.length < 2) throw new Error("The CSV needs a header and at least one contact.");

  const headers = rows[0].map((header, index) =>
    (index === 0 ? header.replace(/^\uFEFF/, "") : header).trim().toLowerCase(),
  );
  const requiredHeaders = [
    "phone_number",
    "consent_ref",
    "consent_at",
    "consent_purpose",
    "time_zone",
  ];
  const missingHeaders = requiredHeaders.filter((header) => !headers.includes(header));
  if (missingHeaders.length) {
    throw new Error(`Missing CSV column(s): ${missingHeaders.join(", ")}.`);
  }
  if (new Set(headers).size !== headers.length) {
    throw new Error("The CSV contains duplicate column names.");
  }

  const indexByHeader = new Map(headers.map((header, index) => [header, index]));
  return rows.slice(1).map((cells, rowIndex) => {
    const value = (header: string) => cells[indexByHeader.get(header) ?? -1]?.trim() ?? "";
    const phoneNumber = value("phone_number");
    const consentRef = value("consent_ref");
    const consentAt = value("consent_at");
    const purpose = value("consent_purpose");
    const timeZone = value("time_zone");
    const priorityText = value("priority");
    const priority = priorityText ? Number(priorityText) : 100;
    if (!phoneNumber || !consentRef || !consentAt || !timeZone) {
      throw new Error(`Row ${rowIndex + 2} is missing required contact evidence.`);
    }
    const parsedDate = new Date(consentAt);
    if (!Number.isFinite(parsedDate.getTime())) {
      throw new Error(`Row ${rowIndex + 2} has an invalid consent_at date.`);
    }
    if (purpose !== "service" && purpose !== "operational" && purpose !== "collections") {
      throw new Error(`Row ${rowIndex + 2} has an unsupported consent_purpose.`);
    }
    if (!Number.isInteger(priority) || priority < 1 || priority > 32767) {
      throw new Error(`Row ${rowIndex + 2} has an invalid priority.`);
    }
    try {
      new Intl.DateTimeFormat("en", { timeZone }).format();
    } catch {
      throw new Error(`Row ${rowIndex + 2} has an invalid IANA time_zone.`);
    }
    return {
      phone_number: phoneNumber,
      priority,
      consent_ref: consentRef,
      consent_at: parsedDate.toISOString(),
      consent_purpose: purpose,
      time_zone: timeZone,
    };
  });
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : formatDateTime(date);
}

export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [audiences, setAudiences] = useState<Audience[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pickWorkflow, setPickWorkflow] = useState(false);
  const [pendingAction, setPendingAction] = useState<Action | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [toast, setToast] = useState("");
  const [audienceName, setAudienceName] = useState("");
  const [sourceReference, setSourceReference] = useState("");
  const [csvFileName, setCsvFileName] = useState("");
  const [csvContacts, setCsvContacts] = useState<CsvContact[]>([]);
  const [attested, setAttested] = useState(false);
  const [scheduledStart, setScheduledStart] = useState("");
  const [scheduledEnd, setScheduledEnd] = useState("");

  async function load() {
    const [row, contactRows, attemptRows, audienceRows, review] = await Promise.all([
      tenantApi<Campaign>(`/campaigns/${params.id}`),
      tenantPage<Contact>(`/campaigns/${params.id}/contacts`),
      tenantPage<Attempt>(`/campaigns/${params.id}/attempts`),
      tenantPage<Audience>(`/campaigns/${params.id}/audiences`),
      tenantApi<Preview>(`/campaigns/${params.id}/preview`),
    ]);
    setCampaign(row);
    setContacts(contactRows);
    setAttempts(attemptRows);
    setAudiences(audienceRows);
    setPreview(review);
  }

  async function clearCampaignWorkflow() {
    setBusy(true);
    setError("");
    try {
      const updated = await tenantApi<Campaign>(`/campaigns/${params.id}/orchestration`, {
        method: "PATCH",
        body: JSON.stringify({ clear_workflow: true }),
      });
      setCampaign(updated);
      setToast("Campaign uses the simple agent-direct path.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not clear workflow bind.");
    } finally {
      setBusy(false);
    }
  }

  async function bindCampaignWorkflow(choice: RoutingChoice) {
    if (choice.kind !== "workflow") return;
    setBusy(true);
    setError("");
    try {
      const updated = await tenantApi<Campaign>(`/campaigns/${params.id}/orchestration`, {
        method: "PATCH",
        body: JSON.stringify({ workflow_definition_id: choice.workflow_definition_id }),
      });
      setCampaign(updated);
      setToast("Campaign will use the workflow for each dial.");
      setPickWorkflow(false);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not bind workflow.");
    } finally {
      setBusy(false);
    }
  }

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
  }, [params.id, loadAttempt]);

  async function selectCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setCsvFileName(file?.name ?? "");
    setCsvContacts([]);
    setError("");
    if (!file) return;
    try {
      setCsvContacts(parseAudienceCsv(await file.text()));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not read the CSV file.");
    }
  }

  async function importAudience() {
    setError("");
    setBusy(true);
    try {
      let result: Audience;
      try {
        result = await tenantApi<Audience>(`/campaigns/${params.id}/audiences`, {
          method: "POST",
          body: JSON.stringify({
            name: audienceName.trim(),
            source_reference: sourceReference.trim(),
            consent_attested: true,
            contacts: csvContacts,
          }),
        });
      } catch (caught) {
        const uncertain =
          !(caught instanceof ApiError) || caught.status === 0 || caught.status >= 500;
        if (uncertain) {
          setError("Could not confirm the audience import. Refresh the audience list before retrying.");
          try {
            await load();
          } catch {
            setLoadError("The import outcome could not be verified. Refresh before retrying.");
          }
        } else {
          setError(caught.message);
        }
        return;
      }
      setToast(
        `Audience staged: ${result.total_contacts} contact(s) accepted, ${result.invalid_contacts} row(s) rejected.`,
      );
      setAudienceName("");
      setSourceReference("");
      setCsvFileName("");
      setCsvContacts([]);
      setAttested(false);
      try {
        await load();
      } catch {
        setLoadError("The audience import succeeded, but the latest review could not be loaded.");
      }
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
      const updated = await tenantApi<Campaign>(`/campaigns/${params.id}/${action}`, {
        method: "POST",
        body,
      });
      setCampaign(updated);
      const completedAction: Record<Action, string> = {
        approve: "approved",
        schedule: "scheduled",
        start: "started",
        pause: "paused",
        resume: "resumed",
        cancel: "cancelled",
      };
      setToast(`Campaign ${completedAction[action]}.`);
      setPendingAction(null);
      try {
        await load();
      } catch {
        setLoadError("The campaign command succeeded, but the latest review and outcomes could not be loaded.");
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The campaign command failed.");
      try {
        await load();
      } catch {
        setLoadError(
          "The command outcome could not be verified because the campaign status could not be refreshed. Refresh before retrying.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const canStart = campaign?.status === "approved" || campaign?.status === "scheduled";
  const canCancel = campaign && campaign.status !== "completed" && campaign.status !== "cancelled";
  const canImport = campaign?.status === "draft" || campaign?.status === "approved";
  const canSchedule = campaign?.status === "approved" || campaign?.status === "scheduled";
  const confirmation = pendingAction ? actionCopy[pendingAction] : null;

  const railSections = [
    { id: "sec-configuration", label: "Configuration", icon: Settings2 },
    { id: "sec-audience", label: "Audience", icon: ClipboardList },
    ...(preview ? [{ id: "sec-preview", label: "Preview", icon: Eye }] : []),
    { id: "sec-run", label: "Run", icon: Play },
    { id: "sec-contacts", label: "Contacts", icon: Users },
    { id: "sec-attempts", label: "Attempts", icon: PhoneOutgoing },
  ];

  return (
    <main className="space-y-6">
      <PageHeader
        title={campaign?.name ?? "Campaign"}
        eyebrow="Build & manage"
        description="Review compliance, stage an audience, inspect forecasts, and manage campaign outcomes."
        actions={campaign ? <Badge variant="outline">{humanize(campaign.status)}</Badge> : null}
      />
      {loading ? <p role="status" className="text-muted-foreground text-sm">Loading campaign…</p> : null}
      {loadError ? (
        <div role="alert" className="space-y-2 text-sm text-critical">
          <p>{loadError}</p>
          <Button variant="outline" size="sm" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
            Retry
          </Button>
        </div>
      ) : null}
      {error ? <p role="alert" className="text-sm text-critical">{error}</p> : null}
      {!loading && !loadError && campaign ? (
        <SectionRailLayout sections={railSections}>
          <FormSection
            id="sec-configuration"
            title="Campaign configuration"
            description="Contact hours apply in each contact's IANA time zone. Planning duration feeds the provisional credit forecast."
          >
            <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-muted-foreground">Purpose</dt>
                <dd className="capitalize">{campaign.purpose}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Pinned voice agent version</dt>
                <dd>{campaign.voice_agent_version_id ?? "Missing"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Orchestration</dt>
                <dd>
                  {campaign.workflow_definition_id
                    ? `Workflow ${campaign.workflow_definition_id}`
                    : "Simple (agent-direct)"}
                </dd>
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void clearCampaignWorkflow()}
                >
                  Use the agent only
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setPickWorkflow(true)}
                >
                  Choose a workflow…
                </Button>
              </div>
              <div>
                <dt className="text-muted-foreground">Contact hours</dt>
                <dd>
                  {campaign.contact_hours_start}–{campaign.contact_hours_end}
                </dd>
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

          <FormSection
            id="sec-audience"
            title="Audience and compliance review"
            description="CSV columns: phone_number, consent_ref, consent_at, consent_purpose, time_zone, and optional priority. Evidence references are operator-provided and are not independently verified by the system."
          >
            {canImport ? (
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="audience-name">Audience name</Label>
                  <Input
                    id="audience-name"
                    value={audienceName}
                    onChange={(event) => setAudienceName(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="audience-source">Source reference</Label>
                  <Input
                    id="audience-source"
                    value={sourceReference}
                    onChange={(event) => setSourceReference(event.target.value)}
                    placeholder="CRM export, case, or approval reference"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="audience-csv">Contact CSV</Label>
                  <Input
                    id="audience-csv"
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(event) => void selectCsv(event)}
                  />
                  {csvFileName ? (
                    <p className="text-muted-foreground text-xs">
                      {csvFileName}: {csvContacts.length} parsed contact(s)
                    </p>
                  ) : null}
                </div>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={attested}
                    onChange={(event) => setAttested(event.target.checked)}
                  />
                  <span>
                    I confirm these records have documented consent for this campaign purpose and
                    each reference identifies that evidence.
                  </span>
                </label>
                <div className="md:col-span-2">
                  <Button
                    disabled={busy || !audienceName.trim() || !csvContacts.length || !attested}
                    onClick={() => void importAudience()}
                  >
                    {busy ? "Importing…" : "Import audience"}
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                Audience imports are locked while this campaign is {humanize(campaign.status).toLowerCase()}.
              </p>
            )}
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
                    <TableRow key={audience.id}>
                      <TableCell>{audience.name}</TableCell>
                      <TableCell>{audience.source_reference || "—"}</TableCell>
                      <TableCell>{audience.total_contacts}</TableCell>
                      <TableCell>{audience.invalid_contacts}</TableCell>
                      <TableCell>
                        {audience.consent_attested
                          ? `Yes · ${audience.consent_attested_by_id ?? "operator"} · ${formatDate(audience.consent_attested_at)}`
                          : "No"}
                      </TableCell>
                      <TableCell>{humanize(audience.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-muted-foreground text-sm">No audiences staged.</p>
            )}
          </FormSection>

          {preview ? (
            <FormSection
              id="sec-preview"
              title="Pre-launch preview"
              description={`${preview.eligible_contacts} eligible · ${preview.blocked_contacts} blocked · ${preview.invalid_contacts} invalid import row(s)`}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="bg-muted rounded-xl p-3 text-sm">
                  <p className="font-medium">
                    Expected scenario: {preview.expected_charge_credits.toLocaleString()} credits
                  </p>
                  <p className="text-muted-foreground">
                    If all eligible contacts connect for the planning duration.
                  </p>
                </div>
                <div className="bg-muted rounded-xl p-3 text-sm">
                  <p className="font-medium">
                    Retry ceiling scenario: {preview.retry_ceiling_credits.toLocaleString()} credits
                  </p>
                  <p className="text-muted-foreground">
                    Assumes every eligible contact reaches the configured attempt cap.
                  </p>
                </div>
              </div>
              <p role="note" className="text-sm font-medium">
                Provisional forecast only: {preview.rate_credits_per_connected_minute} credits per
                connected minute. {preview.pricing_note}
              </p>
              <ul className="space-y-2">
                {preview.checks.map((check) => (
                  <li key={check.code} className="rounded-xl border p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          check.passed ? "outline" : check.blocking ? "destructive" : "secondary"
                        }
                      >
                        {check.passed ? "Passed" : check.blocking ? "Blocked" : "Attention"}
                      </Badge>
                      <span className="font-medium">{check.label}</span>
                      {check.affected_contacts > 0 ? (
                        <span className="text-muted-foreground">
                          {check.affected_contacts} affected
                        </span>
                      ) : null}
                    </div>
                    <p className="text-muted-foreground mt-1">{check.message}</p>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                {campaign.status === "draft" ? (
                  <Button
                    disabled={busy || !preview.can_approve}
                    onClick={() => setPendingAction("approve")}
                  >
                    Approve
                  </Button>
                ) : null}
                {canSchedule ? (
                  <>
                    <div className="space-y-1">
                      <Label htmlFor="scheduled-start">Start time (optional)</Label>
                      <Input
                        id="scheduled-start"
                        type="datetime-local"
                        value={scheduledStart}
                        onChange={(event) => setScheduledStart(event.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="scheduled-end">End time (optional)</Label>
                      <Input
                        id="scheduled-end"
                        type="datetime-local"
                        value={scheduledEnd}
                        onChange={(event) => setScheduledEnd(event.target.value)}
                      />
                    </div>
                    <div className="flex items-end">
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => setPendingAction("schedule")}
                      >
                        Save schedule
                      </Button>
                    </div>
                  </>
                ) : null}
              </div>
            </FormSection>
          ) : null}

          <FormSection id="sec-run" title="Run controls">
            <div className="flex flex-wrap gap-2">
              {canStart ? (
                <Button
                  disabled={busy || !preview?.can_approve}
                  onClick={() => setPendingAction("start")}
                >
                  Start
                </Button>
              ) : null}
              {campaign.status === "running" ? (
                <Button variant="outline" disabled={busy} onClick={() => setPendingAction("pause")}>
                  Pause
                </Button>
              ) : null}
              {campaign.status === "paused" ? (
                <Button
                  variant="outline"
                  disabled={busy || !preview?.can_approve}
                  onClick={() => setPendingAction("resume")}
                >
                  Resume
                </Button>
              ) : null}
              {canCancel ? (
                <Button variant="outline" disabled={busy} onClick={() => setPendingAction("cancel")}>
                  Cancel
                </Button>
              ) : null}
            </div>
            {!preview?.can_approve && (canStart || campaign.status === "paused") ? (
              <p role="status" className="text-muted-foreground text-sm">
                Start and resume are disabled until campaign-level checks pass and at least one
                contact is eligible.
              </p>
            ) : null}
          </FormSection>

          <FormSection id="sec-contacts" title="Contacts and retry eligibility">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Phone</TableHead>
                  <TableHead>Consent evidence</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Time zone</TableHead>
                  <TableHead>State / attempts</TableHead>
                  <TableHead>Next eligible</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contacts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-muted-foreground">
                      No contacts yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  contacts.map((contact) => (
                    <TableRow key={contact.id}>
                      <TableCell>{contact.phone_number}</TableCell>
                      <TableCell>
                        <span>{contact.consent_ref || "Missing reference"}</span>
                        <span className="text-muted-foreground block text-xs">
                          {formatDate(contact.consent_at)}
                        </span>
                      </TableCell>
                      <TableCell>{contact.consent_purpose || "Missing"}</TableCell>
                      <TableCell>{contact.time_zone || "Missing"}</TableCell>
                      <TableCell>
                        {humanize(contact.status)} · {contact.attempt_count}/{campaign.attempt_cap}
                        {contact.finished_reason ? (
                          <span className="text-muted-foreground block text-xs">
                            {contact.finished_reason}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell>{formatDate(contact.next_available_at)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </FormSection>

          <FormSection id="sec-attempts" title="Dial attempts and outcomes">
            {attempts.some((attempt) => attempt.status === "unknown") ? (
              <p role="note" className="text-sm">
                An unknown provider outcome blocks another attempt until a provider event
                reconciles it. Do not retry an unresolved call; manual resolution is not available
                in this interface.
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
                      <TableCell>
                        {attempt.error_message || attempt.error_code || "—"}
                      </TableCell>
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
        </SectionRailLayout>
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
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
      <RoutingDialog
        open={pickWorkflow}
        onOpenChange={setPickWorkflow}
        title="Run a workflow for each call"
        description="Pick a published workflow. It runs for every call this campaign places."
        allowAgent={false}
        allowClear={false}
        busy={busy}
        onSave={bindCampaignWorkflow}
      />
    </main>
  );
}
