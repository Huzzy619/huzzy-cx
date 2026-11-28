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

type Agent = { id: string; name: string; status: string };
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
