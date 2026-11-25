"use client";

import { Headphones, Plus } from "lucide-react";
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
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type Centre = { id: string; name: string; timezone: string; is_active: boolean };

export default function ContactCentresPage() {
  const [rows, setRows] = useState<Centre[]>([]);
  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("Africa/Lagos");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setRows(await tenantPage<Centre>("/contact-centres"));
    setError("");
  }, []);

  useEffect(() => {
    load()
      .catch((caught) => {
        setError(caught instanceof ApiError ? caught.message : "Could not load contact centres.");
      })
      .finally(() => setLoading(false));
  }, [load]);

  async function createCentre() {
    setError("");
    setCreating(true);
    try {
      await tenantApi("/contact-centres", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), timezone: timezone.trim() || "Africa/Lagos" }),
      });
      setName("");
      setOpen(false);
      setToast("Contact centre created.");
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the contact centre.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Contact centres"
        eyebrow="Settings"
        description="Centres group queues, trunks and voice agents for a site."
        actions={
          <Button variant="brand" size="sm" onClick={() => setOpen(true)}>
            <Plus size={16} /> New centre
          </Button>
        }
      />

      <ListShell
        rows={rows}
        loading={loading}
        error={error}
        searchPlaceholder="Search contact centres…"
        emptyTitle="No contact centres yet"
        emptyDescription="Create a centre to attach telephony, queues, and voice agents."
        emptyAction={
          <Button variant="brand" size="sm" onClick={() => setOpen(true)}>
            <Plus size={16} /> New centre
          </Button>
        }
        columns={[
          {
            key: "name",
            header: "Name",
            sticky: true,
            searchValue: (row) => row.name,
            cell: (row) => (
              <span className="inline-flex items-center gap-2">
                <Headphones size={14} className="text-muted-foreground" />
                {row.name}
              </span>
            ),
          },
          {
            key: "timezone",
            header: "Timezone",
            searchValue: (row) => row.timezone,
            cell: (row) => row.timezone,
          },
          {
            key: "active",
            header: "Active",
            cell: (row) => <StatusBadge status={row.is_active ? "Active" : "Inactive"} />,
          },
        ]}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New contact centre</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="centre-name">Name</Label>
              <Input
                id="centre-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Lagos HQ"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="centre-zone">Timezone</Label>
              <Input
                id="centre-zone"
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="brand"
              disabled={!name.trim() || creating}
              onClick={() => void createCentre()}
            >
              {creating ? "Creating…" : "Create centre"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
