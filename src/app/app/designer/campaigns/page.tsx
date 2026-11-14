"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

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
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type Campaign = { id: string; name: string; status: string };
type Centre = { id: string; name: string };
type Channel = { id: string; channel: string; inbound_number: string };
type Agent = { id: string; name: string };

export default function CampaignsPage() {
  const [rows, setRows] = useState<Campaign[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [name, setName] = useState("");
  const [centreId, setCentreId] = useState("");
  const [channelId, setChannelId] = useState("");
  const [agentId, setAgentId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      tenantPage<Campaign>("/campaigns"),
      tenantPage<Centre>("/contact-centres"),
      tenantPage<Agent>("/voice-agents"),
    ])
      .then(async ([campaigns, centreRows, agentRows]) => {
        setRows(campaigns);
        setCentres(centreRows);
        setAgents(agentRows);
        const first = centreRows[0];
        if (first) {
          setCentreId(first.id);
          const channelRows = await tenantPage<Channel>(`/contact-centres/${first.id}/channels`);
          setChannels(channelRows);
          if (channelRows[0]) setChannelId(channelRows[0].id);
        }
        if (agentRows[0]) setAgentId(agentRows[0].id);
      })
      .catch(() => setError("Could not load campaigns."));
  }, []);

  async function createCampaign() {
    setError("");
    try {
      await tenantApi("/campaigns", {
        method: "POST",
        body: JSON.stringify({
          contact_centre_id: centreId,
          channel_connection_id: channelId,
          voice_agent_id: agentId,
          name,
        }),
      });
      setName("");
      setRows(await tenantPage<Campaign>("/campaigns"));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the campaign.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader title="Campaigns" description="Outbound calling programmes for this organisation." />
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="campaign-name">Name</Label>
          <Input id="campaign-name" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <select className="border-input h-9 rounded-md border px-3 text-sm" value={centreId} onChange={(event) => setCentreId(event.target.value)}>
          {centres.map((centre) => (
            <option key={centre.id} value={centre.id}>{centre.name}</option>
          ))}
        </select>
        <select className="border-input h-9 rounded-md border px-3 text-sm" value={channelId} onChange={(event) => setChannelId(event.target.value)}>
          {channels.map((channel) => (
            <option key={channel.id} value={channel.id}>{channel.channel}</option>
          ))}
        </select>
        <select className="border-input h-9 rounded-md border px-3 text-sm" value={agentId} onChange={(event) => setAgentId(event.target.value)}>
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>{agent.name}</option>
          ))}
        </select>
        <Button disabled={!name || !centreId || !channelId || !agentId} onClick={() => void createCampaign()}>
          Create
        </Button>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={2} className="text-muted-foreground">No campaigns yet.</TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Link href={`/app/designer/campaigns/${row.id}`} className="underline">{row.name}</Link>
                </TableCell>
                <TableCell><Badge variant="outline">{row.status}</Badge></TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </main>
  );
}
