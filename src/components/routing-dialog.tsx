"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { tenantPage } from "@/lib/api";

type AgentOption = { id: string; name: string; status: string; active_version_id?: string | null };
type WorkflowOption = { id: string; name: string; status: string };

export type RoutingChoice =
  | { kind: "agent"; voice_agent_version_id: string }
  | { kind: "workflow"; workflow_definition_id: string }
  | { kind: "clear" };

/**
 * Pick what answers a number, channel or campaign: a published voice agent (simplest)
 * or a published workflow. Replaces the old "paste a UUID" browser prompts.
 */
export function RoutingDialog({
  open,
  onOpenChange,
  title,
  description,
  allowAgent = true,
  allowClear = true,
  busy = false,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  allowAgent?: boolean;
  allowClear?: boolean;
  busy?: boolean;
  onSave: (choice: RoutingChoice) => void | Promise<void>;
}) {
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"agent" | "workflow">(allowAgent ? "agent" : "workflow");
  const [value, setValue] = useState("");

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setValue("");
    Promise.all([
      allowAgent ? tenantPage<AgentOption>("/voice-agents?page_size=100").catch(() => []) : Promise.resolve([]),
      tenantPage<WorkflowOption>("/workflows/definitions?page_size=100").catch(() => []),
    ])
      .then(([a, w]) => {
        setAgents(a.filter((agent) => agent.active_version_id));
        setWorkflows(w.filter((workflow) => workflow.status === "active"));
      })
      .finally(() => setLoading(false));
  }, [open, allowAgent]);

  const options = mode === "agent" ? agents.map((a) => ({ id: a.active_version_id as string, name: a.name })) : workflows;
  const empty = !loading && options.length === 0;

  function save() {
    if (mode === "agent") void onSave({ kind: "agent", voice_agent_version_id: value });
    else void onSave({ kind: "workflow", workflow_definition_id: value });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {allowAgent ? (
            <div className="flex gap-2" role="radiogroup" aria-label="Answer with">
              {(["agent", "workflow"] as const).map((item) => (
                <Button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={mode === item}
                  size="sm"
                  variant={mode === item ? "default" : "outline"}
                  onClick={() => {
                    setMode(item);
                    setValue("");
                  }}
                >
                  {item === "agent" ? "A voice agent" : "A workflow"}
                </Button>
              ))}
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label>{mode === "agent" ? "Published voice agent" : "Published workflow"}</Label>
            <Select value={value} onValueChange={setValue} disabled={loading || empty}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={loading ? "Loading…" : empty ? "None available" : "Choose one…"} />
              </SelectTrigger>
              <SelectContent>
                {options.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {empty ? (
              <p className="text-muted-foreground text-xs">
                {mode === "agent" ? "You haven’t published a voice agent yet. " : "You haven’t published a workflow yet. "}
                <Link className="text-brand-text hover:underline" href={mode === "agent" ? "/app/designer/voice-agents" : "/app/designer/workflows"}>
                  {mode === "agent" ? "Open voice agents →" : "Open workflows →"}
                </Link>
              </p>
            ) : null}
          </div>
        </div>
        <DialogFooter className="sm:justify-between">
          {allowClear ? (
            <Button variant="ghost" disabled={busy} onClick={() => void onSave({ kind: "clear" })}>
              {allowAgent ? "Stop using a workflow" : "Remove workflow"}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button disabled={!value || busy} onClick={save}>
              {busy ? "Saving…" : "Save"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
