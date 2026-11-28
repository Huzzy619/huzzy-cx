"use client";

import { enumLabel } from "@/lib/labels";
import { ListOrdered, Plus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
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

type Centre = { id: string; name: string };
type Queue = {
  id: string;
  name: string;
  routing_strategy: string;
  is_active: boolean;
  centre: string;
  centreId: string;
};

export default function QueuesPage() {
  const [rows, setRows] = useState<Queue[]>([]);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [centreId, setCentreId] = useState("");
  const [name, setName] = useState("");
  const [strategy, setStrategy] = useState("round_robin");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const centreRows = await tenantPage<Centre>("/contact-centres");
    setCentres(centreRows);
    setCentreId((current) => current || centreRows[0]?.id || "");
    const nested = await Promise.all(
      centreRows.map(async (centre) => {
        const queues = await tenantPage<Omit<Queue, "centre" | "centreId">>(
          `/contact-centres/${centre.id}/queues`,
        );
        return queues.map((queue) => ({
          ...queue,
          centre: centre.name,
          centreId: centre.id,
        }));
      }),
    );
    setRows(nested.flat());
    setError("");
  }, []);

  useEffect(() => {
    load()
      .catch(() => setError("Could not load queues."))
      .finally(() => setLoading(false));
  }, [load]);

  async function createQueue() {
    setError("");
    setCreating(true);
    try {
      await tenantApi(`/contact-centres/${centreId}/queues`, {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          routing_strategy: strategy,
          max_wait_seconds: 60,
        }),
      });
      setName("");
      setOpen(false);
      setToast("Queue created.");
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the queue.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Queues"
        eyebrow="Supervise"
        description="Routing queues for each contact centre."
        actions={
          <Button variant="brand" size="sm" onClick={() => setOpen(true)}>
            <Plus size={16} /> New queue
          </Button>
        }
      />

      <ListShell
        rows={rows}
        loading={loading}
        error={error}
        rowHref={(row) => `/app/supervisor/queues/${row.id}`}
        searchPlaceholder="Search queues…"
        emptyTitle="No queues yet"
        emptyDescription="Create a queue for a contact centre so agents and voice assistants can hand off work."
        emptyAction={
          <Button variant="brand" size="sm" onClick={() => setOpen(true)}>
            <Plus size={16} /> New queue
          </Button>
        }
        columns={[
          {
            key: "name",
            header: "Queue",
            sticky: true,
            searchValue: (row) => `${row.name} ${row.centre}`,
            cell: (row) => (
              <span className="inline-flex items-center gap-2">
                <ListOrdered size={14} className="text-muted-foreground" />
                {row.name}
              </span>
            ),
          },
          {
            key: "centre",
            header: "Centre",
            searchValue: (row) => row.centre,
            cell: (row) => row.centre,
          },
          {
            key: "strategy",
            header: "Strategy",
            searchValue: (row) => enumLabel("routingStrategy", row.routing_strategy),
            cell: (row) => enumLabel("routingStrategy", row.routing_strategy),
          },
          {
            key: "active",
            header: "Active",
            cell: (row) => (
              <StatusBadge status={row.is_active ? "Active" : "Inactive"} />
            ),
          },
        ]}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New queue</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="queue-name">Name</Label>
              <Input
                id="queue-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Payments"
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
            <div className="space-y-1.5">
              <Label>Strategy</Label>
              <Select value={strategy} onValueChange={setStrategy}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="round_robin">Round robin</SelectItem>
                  <SelectItem value="longest_idle">Longest idle</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {!centres.length ? (
              <p className="text-muted-foreground text-sm">
                Add a contact centre first.{" "}
                <Link
                  href="/app/settings/contact-centres"
                  className="text-brand-text font-medium hover:underline"
                >
                  Open contact centres
                </Link>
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
              onClick={() => void createQueue()}
            >
              {creating ? "Creating…" : "Create queue"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
