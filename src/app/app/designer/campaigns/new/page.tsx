"use client";

import { CHANNEL_LABEL } from "@/lib/interactions";
import { humanize } from "@/lib/format";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { FormSection } from "@/components/console/form-section";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type Campaign = { id: string; name: string; status: string };
type Centre = { id: string; name: string };
type Channel = { id: string; channel: string; inbound_number: string };
type Agent = {
  id: string;
  name: string;
  contact_centre_id: string;
  status: string;
  active_version_id: string | null;
};

export default function NewCampaignPage() {
  const router = useRouter();
  const [centres, setCentres] = useState<Centre[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [name, setName] = useState("");
  const [centreId, setCentreId] = useState("");
  const [channelId, setChannelId] = useState("");
  const [agentId, setAgentId] = useState("");
  const [purpose, setPurpose] = useState("service");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [channelError, setChannelError] = useState("");
  const [loading, setLoading] = useState(true);
  const [channelLoading, setChannelLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      tenantPage<Centre>("/contact-centres"),
      tenantPage<Agent>("/voice-agents"),
    ])
      .then(([centreRows, agentRows]) => {
        if (cancelled) return;
        setCentres(centreRows);
        setAgents(agentRows);
        setCentreId(centreRows[0]?.id ?? "");
        setLoadError("");
      })
      .catch(() => {
        if (!cancelled) setLoadError("Could not load campaign setup. Try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const eligibleAgents = useMemo(
    () =>
      agents.filter(
        (agent) =>
          agent.status === "active" &&
          Boolean(agent.active_version_id) &&
          agent.contact_centre_id === centreId,
      ),
    [agents, centreId],
  );

  useEffect(() => {
    setAgentId((current) =>
      eligibleAgents.some((agent) => agent.id === current)
        ? current
        : eligibleAgents[0]?.id ?? "",
    );
  }, [eligibleAgents]);

  useEffect(() => {
    let cancelled = false;
    setChannels([]);
    setChannelId("");
    setChannelError("");
    if (!centreId) {
      setChannelLoading(false);
      return;
    }
    setChannelLoading(true);
    tenantPage<Channel>(`/contact-centres/${centreId}/channels`)
      .then((channelRows) => {
        if (cancelled) return;
        const voiceChannels = channelRows.filter(
          (channel) => channel.channel.toLowerCase() === "voice",
        );
        setChannels(voiceChannels);
        setChannelId(voiceChannels[0]?.id ?? "");
      })
      .catch(() => {
        if (!cancelled) setChannelError("Could not load channels for this contact centre.");
      })
      .finally(() => {
        if (!cancelled) setChannelLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [centreId]);

  async function createCampaign() {
    setError("");
    setCreating(true);
    try {
      const created = await tenantApi<Campaign>("/campaigns", {
        method: "POST",
        body: JSON.stringify({
          contact_centre_id: centreId,
          channel_connection_id: channelId,
          voice_agent_id: agentId,
          name: name.trim(),
          purpose,
          estimated_minutes_per_attempt: 3,
          contact_hours_start: "09:00",
          contact_hours_end: "17:00",
          attempt_cap: 3,
        }),
      });
      router.push(`/app/designer/campaigns/${created.id}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the campaign.");
      setCreating(false);
    }
  }

  const canCreate =
    !loading &&
    !loadError &&
    Boolean(name.trim()) &&
    Boolean(centreId) &&
    !channelLoading &&
    Boolean(channelId) &&
    Boolean(agentId) &&
    !creating;

  return (
    <main className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="New campaign"
        eyebrow="Build & manage"
        description="Set the identity and routing. Contact hours, duration, and attempt caps are managed on the campaign after creation."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/app/designer/campaigns">Cancel</Link>
          </Button>
        }
      />

      <FormSection
        title="Campaign identity"
        description="Name the programme and choose which centre, channel, and published agent will place the calls."
      >
        <div className="space-y-1.5">
          <Label htmlFor="campaign-name">Name</Label>
          <Input
            id="campaign-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Collections follow-up"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Purpose</Label>
            <Select value={purpose} onValueChange={setPurpose}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="service">Service</SelectItem>
                <SelectItem value="operational">Operational</SelectItem>
                <SelectItem value="collections">Collections</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Contact centre</Label>
            <Select
              value={centreId || undefined}
              onValueChange={setCentreId}
              disabled={!centres.length}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a centre" />
              </SelectTrigger>
              <SelectContent>
                {centres.map((centre) => (
                  <SelectItem key={centre.id} value={centre.id}>
                    {centre.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Voice channel</Label>
            <Select
              value={channelId || undefined}
              onValueChange={setChannelId}
              disabled={!channels.length || channelLoading}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={
                    channelLoading
                      ? "Loading channels…"
                      : channelError
                        ? "Could not load channels"
                        : "Select a channel"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {channels.map((channel) => (
                  <SelectItem key={channel.id} value={channel.id}>
                    {CHANNEL_LABEL[channel.channel] ?? humanize(channel.channel)}
                    {channel.inbound_number ? ` · ${channel.inbound_number}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Voice agent</Label>
            <Select
              value={agentId || undefined}
              onValueChange={setAgentId}
              disabled={!eligibleAgents.length}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a published agent" />
              </SelectTrigger>
              <SelectContent>
                {eligibleAgents.map((agent) => (
                  <SelectItem key={agent.id} value={agent.id}>
                    {agent.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {loadError ? (
          <p role="alert" className="text-sm text-critical">
            {loadError}
          </p>
        ) : null}
        {channelError ? (
          <p role="alert" className="text-sm text-critical">
            {channelError}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-critical">
            {error}
          </p>
        ) : null}
        {!loading && !loadError && centres.length === 0 ? (
          <p role="status" className="text-muted-foreground text-sm">
            Add a contact centre before creating a campaign.{" "}
            <Link href="/app/settings/contact-centres" className="text-brand-text font-medium hover:underline">
              Open contact centres
            </Link>
          </p>
        ) : null}
        {!loading &&
        !loadError &&
        centres.length > 0 &&
        !channelLoading &&
        !channelError &&
        channels.length === 0 ? (
          <p role="status" className="text-muted-foreground text-sm">
            No outbound voice channel is connected to this contact centre.{" "}
            <Link href="/app/settings/telephony" className="text-brand-text font-medium hover:underline">
              Connect telephony
            </Link>
          </p>
        ) : null}
        {!loading && !loadError && eligibleAgents.length === 0 ? (
          <p role="status" className="text-muted-foreground text-sm">
            Publish and activate a voice agent in this contact centre first.{" "}
            <Link href="/app/designer/voice-agents" className="text-brand-text font-medium hover:underline">
              Open voice agents
            </Link>
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" asChild>
            <Link href="/app/designer/campaigns">Cancel</Link>
          </Button>
          <Button variant="brand" disabled={!canCreate} onClick={() => void createCampaign()}>
            {creating ? "Creating…" : "Create campaign"}
          </Button>
        </div>
      </FormSection>
    </main>
  );
}
