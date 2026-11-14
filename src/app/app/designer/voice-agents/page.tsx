"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type Agent = { id: string; name: string; status: string };
type Centre = { id: string; name: string };

export default function VoiceAgentsPage() {
  const [rows, setRows] = useState<Agent[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [name, setName] = useState("");
  const [centreId, setCentreId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [agents, centreRows] = await Promise.all([
      tenantPage<Agent>("/voice-agents"),
      tenantPage<Centre>("/contact-centres"),
    ]);
    setRows(agents);
    setCentres(centreRows);
    setCentreId((current) => current || centreRows[0]?.id || "");
    setError("");
  }, []);

  useEffect(() => {
    load()
      .catch((caught) => {
        setError(caught instanceof ApiError ? caught.message : "Could not load voice agents.");
      })
      .finally(() => setLoading(false));
  }, [load]);

  async function createAgent() {
    setError("");
    try {
      const created = await tenantApi<Agent>("/voice-agents", {
        method: "POST",
        body: JSON.stringify({ contact_centre_id: centreId, name: name.trim() }),
      });
      setName("");
      setRows((current) => [created, ...current.filter((row) => row.id !== created.id)]);
      try {
        await load();
      } catch {
        // Keep the optimistic row if the refresh fails.
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the voice agent.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader title="Voice agents" description="Assistants that answer and route calls." />
      <Card>
        <CardHeader>
          <CardTitle>New voice agent</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="agent-name">Name</Label>
            <Input id="agent-name" value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="agent-centre">Contact centre</Label>
            <select
              id="agent-centre"
              className="border-input bg-background h-9 rounded-md border px-3 text-sm"
              value={centreId}
              onChange={(event) => setCentreId(event.target.value)}
            >
              {centres.length === 0 ? <option value="">No centres yet</option> : null}
              {centres.map((centre) => (
                <option key={centre.id} value={centre.id}>
                  {centre.name}
                </option>
              ))}
            </select>
          </div>
          <Button disabled={!name.trim() || !centreId} onClick={() => void createAgent()}>
            Create
          </Button>
        </CardContent>
      </Card>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {loading ? <p className="text-muted-foreground text-sm">Loading…</p> : null}
        {!loading && rows.length === 0 ? (
          <p className="text-muted-foreground text-sm">No voice agents yet.</p>
        ) : null}
        {rows.map((agent) => (
          <Link key={agent.id} href={`/app/designer/voice-agents/${agent.id}`}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-3">
                  {agent.name}
                  <Badge variant="outline">{agent.status}</Badge>
                </CardTitle>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </main>
  );
}
