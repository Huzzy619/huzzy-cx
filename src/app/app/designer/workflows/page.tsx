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
import { buildTemplate, documentOf, WORKFLOW_TEMPLATES, type TemplateKey } from "@/components/workflow/templates";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";
import type { WorkflowDefinitionRecord } from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

export default function WorkflowsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<WorkflowDefinitionRecord[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [name, setName] = useState("");
  const [template, setTemplate] = useState<TemplateKey>("blank");
  const [agentVersion, setAgentVersion] = useState("");

  // Templates fill the agent step with the designer's first published agent, if any.
  useEffect(() => {
    if (!nameOpen) return;
    let cancelled = false;
    tenantPage<{ active_version_id?: string | null }>("/voice-agents")
      .then((agents) => {
        if (!cancelled) setAgentVersion(String(agents.find((agent) => agent.active_version_id)?.active_version_id ?? ""));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [nameOpen]);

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
        // DAG-26: nothing is created until this confirm; the template's steps arrive with the draft.
        body: JSON.stringify({
          name: name.trim() || "Untitled workflow",
          channel_scope: "any",
          draft: template === "blank" ? null : (() => {
            const built = buildTemplate(template, agentVersion);
            return documentOf(built.nodes, built.edges);
          })(),
        }),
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
      <Dialog
        open={nameOpen}
        onOpenChange={(open) => {
          setNameOpen(open);
          if (!open) setTemplate("blank");
        }}
      >
        <DialogContent className="sm:max-w-xl" data-cy="new-workflow-dialog">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (name.trim()) void createWorkflow();
            }}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>New workflow</DialogTitle>
              <DialogDescription>
                A workflow is the path a call or message follows: what starts it, what happens, how it ends. Name it and pick a starting point. Nothing is saved until you create it.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="workflow-name">Name</Label>
              <Input id="workflow-name" autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Refund request handling" />
            </div>
            <fieldset className="space-y-1.5">
              <legend className="mb-1.5 text-sm font-medium">Start from</legend>
              <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
                {WORKFLOW_TEMPLATES.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="radio"
                    aria-checked={template === item.key}
                    data-cy={`template-${item.key}`}
                    onClick={() => setTemplate(item.key)}
                    className={cn(
                      "hover:bg-muted/60 rounded-xl border p-3 text-left transition-colors",
                      template === item.key && "border-brand bg-muted/60",
                    )}
                  >
                    <span className="block text-sm font-semibold">{item.name}</span>
                    <span className="text-muted-foreground block text-xs">{item.description}</span>
                  </button>
                ))}
              </div>
              {template !== "blank" && !agentVersion ? (
                <p className="text-muted-foreground text-2xs">No published voice agent yet: the agent step will ask you to pick one.</p>
              ) : null}
            </fieldset>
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
