"use client";

import { Bot, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { formatDateTime } from "@/lib/format";

type Agent = {
  id: string;
  name: string;
  status: string;
  // STUDIO-01 columns, merged from /suite/agents and /analytics/agents (7 days).
  live_version?: number | null;
  has_draft?: boolean;
  changes_ahead?: number | null;
  channels?: number;
  suite_status?: string;
  last_edited_at?: string | null;
  conversations?: number | null;
  ai_resolved_rate?: number | null;
  escalated_rate?: number | null;
};
type Overview = Omit<Agent, "name" | "status"> & { id: string };
type Fleet = { agent_id: string; conversations: number; ai_resolved_rate: number | null; escalated_rate: number | null };

const SUITE_LABEL: Record<string, string> = {
  pass: "Passing",
  fail: "Failing",
  pass_stale: "Passed (draft changed)",
  fail_stale: "Failed (draft changed)",
  never_run: "Never run",
};

const pct = (value: number | null | undefined) => (value === null || value === undefined ? "—" : `${value}%`);
type Centre = { id: string; name: string };

export default function VoiceAgentsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Agent[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [centreId, setCentreId] = useState("");
  const [error, setError] = useState("");
  const [createError, setCreateError] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [partial, setPartial] = useState("");

  const load = useCallback(async () => {
    const [agents, centreRows] = await Promise.all([
      tenantPage<Agent>("/voice-agents"),
      tenantPage<Centre>("/contact-centres"),
    ]);
    const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    const [overview, fleet] = await Promise.allSettled([
      tenantApi<Overview[]>("/suite/agents"),
      tenantApi<{ items: Fleet[] }>(`/analytics/agents?from=${encodeURIComponent(since)}`),
    ]);
    const byId = new Map(overview.status === "fulfilled" ? overview.value.map((row) => [row.id, row]) : []);
    const stats = new Map(fleet.status === "fulfilled" ? fleet.value.items.map((row) => [row.agent_id, row]) : []);
    setPartial(
      overview.status === "rejected" || fleet.status === "rejected"
        ? "Some columns couldn’t load (draft, suite or 7-day figures)."
        : "",
    );
    setRows(
      agents.map((agent) => {
        const extra = byId.get(agent.id);
        const fig = stats.get(agent.id);
        return {
          ...agent,
          ...(extra ?? {}),
          conversations: fleet.status === "fulfilled" ? (fig?.conversations ?? 0) : null,
          ai_resolved_rate: fig?.ai_resolved_rate ?? null,
          escalated_rate: fig?.escalated_rate ?? null,
        };
      }),
    );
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
    setCreateError("");
    setCreating(true);
    try {
      const created = await tenantApi<Agent>("/voice-agents", {
        method: "POST",
        body: JSON.stringify({ contact_centre_id: centreId, name: name.trim() }),
      });
      setOpen(false);
      setName("");
      router.push(`/app/designer/voice-agents/${created.id}`);
    } catch (caught) {
      setCreateError(
        caught instanceof ApiError ? caught.message : "Could not create the voice agent.",
      );
      setCreating(false);
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Voice agents"
        eyebrow="Build & manage"
        description="Used directly on numbers and campaigns, or attached inside optional workflows."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild data-cy="voice-agents-templates">
              <Link href="/app/designer/voice-agents/templates">Start from a template</Link>
            </Button>
            <Button variant="brand" size="sm" onClick={() => setOpen(true)}>
              <Plus size={16} /> New voice agent
            </Button>
          </div>
        }
      />

      {partial ? <p className="text-degraded text-sm">{partial}</p> : null}
      <ListShell
        rows={rows}
        loading={loading}
        error={error}
        rowHref={(row) => `/app/designer/voice-agents/${row.id}`}
        searchPlaceholder="Search voice agents…"
        emptyTitle="No voice agents yet"
        emptyDescription="Create an assistant, configure its prompt and tools, then publish it for live calls."
        emptyAction={
          <Button variant="brand" size="sm" onClick={() => setOpen(true)}>
            <Plus size={16} /> New voice agent
          </Button>
        }
        columns={[
          {
            key: "name",
            header: "Voice agent",
            sticky: true,
            searchValue: (row) => row.name,
            cell: (row) => (
              <span className="inline-flex items-center gap-2">
                <Bot size={14} className="text-muted-foreground" />
                {row.name}
              </span>
            ),
          },
          {
            key: "status",
            header: "Status",
            searchValue: (row) => row.status,
            cell: (row) => <StatusBadge status={row.status} />,
          },
          {
            key: "live",
            header: "Live version",
            cell: (row) => (row.live_version ? `v${row.live_version}` : "—"),
          },
          {
            key: "draft",
            header: "Draft",
            cell: (row) =>
              row.has_draft === undefined
                ? "—"
                : !row.has_draft
                  ? "No draft"
                  : row.changes_ahead === null || row.changes_ahead === undefined
                    ? "Not published yet"
                    : `${row.changes_ahead} change${row.changes_ahead === 1 ? "" : "s"} ahead`,
          },
          { key: "channels", header: "Numbers", cell: (row) => (row.channels === undefined ? "—" : String(row.channels)) },
          {
            key: "conversations",
            header: "Conversations (7d)",
            cell: (row) => (row.conversations === null || row.conversations === undefined ? "—" : String(row.conversations)),
          },
          { key: "resolution", header: "Resolution", cell: (row) => pct(row.ai_resolved_rate) },
          { key: "escalation", header: "Escalation", cell: (row) => pct(row.escalated_rate) },
          {
            key: "suite",
            header: "Test suite",
            cell: (row) => (row.suite_status ? SUITE_LABEL[row.suite_status] ?? "—" : "—"),
          },
          {
            key: "edited",
            header: "Last edited",
            cell: (row) => (row.last_edited_at ? formatDateTime(row.last_edited_at) : "—"),
          },
        ]}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New voice agent</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="agent-name">Name</Label>
              <Input
                id="agent-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Payments assistant"
              />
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
            {!centres.length ? (
              <p className="text-muted-foreground text-sm">
                Add a contact centre first.{" "}
                <Link href="/app/settings/contact-centres" className="text-brand-text font-medium hover:underline">
                  Open contact centres
                </Link>
              </p>
            ) : null}
            {createError ? (
              <p role="alert" className="text-sm text-critical">
                {createError}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="brand"
              disabled={!name.trim() || !centreId || creating}
              onClick={() => void createAgent()}
            >
              {creating ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
