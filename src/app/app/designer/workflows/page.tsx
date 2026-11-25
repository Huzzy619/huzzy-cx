"use client";

import { GitBranch, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";
import type { WorkflowDefinitionRecord } from "@/lib/workflow-types";

export default function WorkflowsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<WorkflowDefinitionRecord[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [name, setName] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await tenantPage<WorkflowDefinitionRecord>("/workflows/definitions"));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not load workflows.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createWorkflow() {
    setError("");
    setCreating(true);
    try {
      const created = await tenantApi<WorkflowDefinitionRecord>("/workflows/definitions", {
        method: "POST",
        body: JSON.stringify({ name: name.trim() || "Untitled workflow", channel_scope: "any" }),
      });
      router.push(`/app/designer/workflows/${created.id}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create a workflow.");
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflows"
        eyebrow="Optional orchestration"
        description="Optional journey graphs. Simple setup still works: bind a published agent to a number, channel, or campaign without a workflow."
        actions={
          <Button variant="brand" size="sm" disabled={creating} onClick={() => setNameOpen(true)}>
            <Plus size={16} /> {creating ? "Creating…" : "New workflow"}
          </Button>
        }
      />
      <Dialog open={nameOpen} onOpenChange={setNameOpen}>
        <DialogContent>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (name.trim()) void createWorkflow();
            }}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>Name your workflow</DialogTitle>
              <DialogDescription>
                A workflow is the path a call or message follows: what starts it, what happens, how it ends. You can start from a template next.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="workflow-name">Name</Label>
              <Input id="workflow-name" autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Refund request handling" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNameOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim() || creating}>
                {creating ? "Creating…" : "Create and open"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ListShell
        rows={rows}
        loading={loading}
        error={error}
        rowHref={(row) => `/app/designer/workflows/${row.id}`}
        searchPlaceholder="Search workflows…"
        emptyTitle="No workflows yet"
        emptyDescription="Optional. Use a workflow when a conversation needs steps around the AI agent, like checking identity first or asking a supervisor to approve a refund. Otherwise you can bind an agent straight to a number."
        emptyAction={
          <Button variant="brand" size="sm" disabled={creating} onClick={() => setNameOpen(true)}>
            <Plus size={16} /> New workflow
          </Button>
        }
        columns={[
          {
            key: "name",
            header: "Workflow",
            sticky: true,
            searchValue: (row) => row.name,
            cell: (row) => (
              <span className="inline-flex items-center gap-2">
                <GitBranch size={14} className="text-muted-foreground" />
                {row.name}
              </span>
            ),
          },
          {
            key: "trigger",
            header: "Trigger",
            searchValue: (row) => row.trigger || "",
            cell: (row) => row.trigger || "—",
          },
          {
            key: "version",
            header: "Version",
            cell: (row) => (row.published_version ? `v${row.published_version}` : "—"),
          },
          {
            key: "status",
            header: "Status",
            searchValue: (row) => row.status,
            cell: (row) => (
              <StatusBadge status={row.status === "active" ? "Published" : "Draft"} />
            ),
          },
        ]}
      />
    </div>
  );
}
