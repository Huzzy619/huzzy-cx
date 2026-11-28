"use client";

import type { Edge } from "@xyflow/react";
import { CircleAlert, Copy, ExternalLink, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateTime, humanize } from "@/lib/format";
import {
  edgeLabelOptionsFor,
  kindConfigFields,
  nodeKindMeta,
  type ConfigFieldDef,
  type ConfigOption,
  type NodeKind,
  type WorkflowNode,
  type WorkflowNodeData,
  type WorkflowRunPath,
} from "@/lib/workflow-types";

const CUSTOM_VALUE = "__custom__";
const EMPTY_VALUE = "__empty__";

export const LIVE_KINDS = new Set<NodeKind>(["trigger", "agent", "condition", "timer", "jev", "action", "approval", "human", "end"]);

const CONDITION_FIELDS = ["amount", "verified", "intent", "channel", "customer_tier"];
const CONDITION_OPERATORS = [
  { value: "==", label: "is" },
  { value: "!=", label: "is not" },
  { value: "<=", label: "is at most" },
  { value: ">=", label: "is at least" },
  { value: "<", label: "is less than" },
  { value: ">", label: "is more than" },
];
const CONDITION_PATTERN = /^state\.([A-Za-z_][\w.]*)\s*(==|!=|<=|>=|<|>)\s*(.+)$/;

/** Build `state.field op value` without hand-typing it; falls back to raw text for anything else. */
function ConditionBuilder({ value, disabled, onChange }: { value: string; disabled?: boolean; onChange: (next: string) => void }) {
  const parse = (text: string) => {
    const match = CONDITION_PATTERN.exec(text.trim());
    return match ? { field: match[1], operator: match[2], operand: match[3] } : null;
  };
  const initial = parse(value);
  const [raw, setRaw] = useState(Boolean(value.trim()) && !initial);
  // Local state, so half-typed input isn't wiped by re-deriving it from an incomplete expression.
  const [parts, setParts] = useState(initial ?? { field: "", operator: "==", operand: "" });
  const composed = (next: typeof parts) => (next.field && next.operand ? `state.${next.field} ${next.operator} ${next.operand}` : "");

  // Follow outside changes (undo/redo) when they describe a complete expression.
  useEffect(() => {
    const incoming = parse(value);
    if (incoming && composed(parts) !== value.trim()) setParts(incoming);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const update = (patch: Partial<typeof parts>) => {
    const next = { ...parts, ...patch };
    setParts(next);
    onChange(composed(next));
  };
  return (
    <div className="space-y-2" data-cy="condition-builder">
      <Label>Take the “true” path when</Label>
      {raw ? (
        <Input disabled={disabled} value={value} placeholder="state.amount <= 10000" onChange={(event) => onChange(event.target.value)} aria-label="Condition expression" />
      ) : (
        <div className="space-y-2">
          <Input disabled={disabled} list="condition-fields" value={parts.field} placeholder="field, e.g. amount" aria-label="Field" onChange={(event) => update({ field: event.target.value })} />
          <datalist id="condition-fields">
            {CONDITION_FIELDS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <Select disabled={disabled} value={parts.operator} onValueChange={(next) => update({ operator: next })}>
            <SelectTrigger className="w-full" aria-label="Comparison">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CONDITION_OPERATORS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input disabled={disabled} value={parts.operand} placeholder="value, e.g. 10000" aria-label="Value" onChange={(event) => update({ operand: event.target.value })} />
        </div>
      )}
      <p className="text-muted-foreground text-2xs" data-cy="condition-readout">
        {value.trim() ? <>Reads as: <code className="bg-muted rounded px-1">{value}</code></> : "Pick a field, a comparison and a value. The other path is “false”."}
      </p>
      {!disabled ? (
        <button type="button" className="text-brand-text text-xs hover:underline" onClick={() => setRaw((current) => !current)}>
          {raw ? "Use the builder" : "Edit as text"}
        </button>
      ) : null}
    </div>
  );
}

/** Pick or type the label of a line; shared by the inspector and the on-line editor (DAG-22). */
export function EdgeLabelPicker({
  label,
  sourceKind,
  disabled,
  onChange,
  autoFocus,
}: {
  label: string;
  sourceKind: NodeKind | null;
  disabled?: boolean;
  onChange: (next: string) => void;
  autoFocus?: boolean;
}) {
  const choices = edgeLabelOptionsFor(sourceKind);
  const known = choices.some((option) => option.value === label);
  const [custom, setCustom] = useState(Boolean(label) && !known);
  const selectValue = custom ? CUSTOM_VALUE : known ? label || EMPTY_VALUE : undefined;
  return (
    <div className="space-y-1.5">
      <Select
        disabled={disabled}
        value={selectValue}
        onValueChange={(next) => {
          if (next === CUSTOM_VALUE) {
            setCustom(true);
            return;
          }
          setCustom(false);
          onChange(next === EMPTY_VALUE ? "" : next);
        }}
      >
        <SelectTrigger autoFocus={autoFocus} className="w-full" aria-label="Path label" data-cy="edge-label-select">
          <SelectValue placeholder="Pick when to take this path…" />
        </SelectTrigger>
        <SelectContent>
          {choices.map((option) => (
            <SelectItem key={option.value || EMPTY_VALUE} value={option.value || EMPTY_VALUE}>
              {option.label || "(default)"}
            </SelectItem>
          ))}
          <SelectItem value={CUSTOM_VALUE}>Custom…</SelectItem>
        </SelectContent>
      </Select>
      {custom ? <Input disabled={disabled} value={label} placeholder="custom label" aria-label="Custom path label" onChange={(event) => onChange(event.target.value)} /> : null}
    </div>
  );
}

type RunStep = WorkflowRunPath["steps"][number];

export function Inspector({
  node,
  edge,
  edgeSourceKind,
  selectedCount,
  readOnly,
  agentOptions,
  queueOptions,
  runStep,
  run,
  onUpdateNode,
  onUpdateEdgeLabel,
  onDuplicate,
  onDelete,
}: {
  node: WorkflowNode | null;
  edge: Edge | null;
  edgeSourceKind: NodeKind | null;
  selectedCount: number;
  readOnly: boolean;
  agentOptions: ConfigOption[];
  queueOptions: ConfigOption[];
  runStep: RunStep | null;
  run: WorkflowRunPath | null;
  onUpdateNode: (patch: Partial<WorkflowNodeData>) => void;
  onUpdateEdgeLabel: (label: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const [customKeys, setCustomKeys] = useState<Record<string, boolean>>({});

  function options(field: ConfigFieldDef): ConfigOption[] {
    if (field.resource === "agent_version") return agentOptions;
    if (field.resource === "queue") return queueOptions;
    return field.options ?? [];
  }

  function toggleMulti(key: string, option: string, checked: boolean) {
    if (!node) return;
    const current = String(node.data.config[key] || "").split(",").map((part) => part.trim()).filter(Boolean);
    const next = checked ? Array.from(new Set([...current, option])) : current.filter((part) => part !== option);
    onUpdateNode({ config: { [key]: next.join(",") } });
  }

  function renderField(field: ConfigFieldDef) {
    if (!node) return null;
    const value = node.data.config[field.key] ?? "";
    const opts = options(field);
    const fieldId = `cfg-${field.key}`;
    if (node.data.kind === "condition" && field.key === "expression") {
      return <ConditionBuilder key={`${node.id}-expression`} disabled={readOnly} value={value} onChange={(next) => onUpdateNode({ config: { expression: next } })} />;
    }
    const customKey = `${node.id}:${field.key}`;
    const usingCustom = Boolean(field.allowCustom) && (customKeys[customKey] || (Boolean(value) && !opts.some((option) => option.value === value)));

    if (field.control === "multi" && field.options) {
      const selectedValues = new Set(value.split(",").map((part) => part.trim()).filter(Boolean));
      return (
        <div key={field.key} className="space-y-1.5">
          <Label>{field.label}</Label>
          <div className="space-y-1.5 rounded-lg border px-2.5 py-2">
            {field.options.map((option) => (
              <label key={option.value} className="flex items-center gap-2 text-sm">
                <input type="checkbox" disabled={readOnly} checked={selectedValues.has(option.value)} onChange={(event) => toggleMulti(field.key, option.value, event.target.checked)} />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </div>
      );
    }

    if (field.control === "select" || field.control === "resource") {
      return (
        <div key={field.key} className="space-y-1.5">
          <Label htmlFor={fieldId}>{field.label}</Label>
          <Select
            disabled={readOnly}
            value={usingCustom ? CUSTOM_VALUE : value || undefined}
            onValueChange={(next) => {
              if (next === CUSTOM_VALUE) {
                setCustomKeys((current) => ({ ...current, [customKey]: true }));
                return;
              }
              setCustomKeys((current) => {
                const copy = { ...current };
                delete copy[customKey];
                return copy;
              });
              onUpdateNode({ config: { [field.key]: next } });
            }}
          >
            <SelectTrigger id={fieldId} className="w-full">
              <SelectValue placeholder={field.control === "resource" && !opts.length ? "None available yet" : "Select…"} />
            </SelectTrigger>
            <SelectContent>
              {opts.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
              {field.allowCustom ? <SelectItem value={CUSTOM_VALUE}>Custom…</SelectItem> : null}
            </SelectContent>
          </Select>
          {usingCustom ? (
            <Input disabled={readOnly} value={value} placeholder={field.placeholder || "Enter a custom value"} onChange={(event) => onUpdateNode({ config: { [field.key]: event.target.value } })} />
          ) : null}
          {field.resource === "agent_version" && !opts.length ? <p className="text-muted-foreground text-2xs">Publish a voice agent first, then pick it here.</p> : null}
          {field.resource === "queue" && !opts.length ? <p className="text-muted-foreground text-2xs">Create a queue under Supervisor before escalating here.</p> : null}
        </div>
      );
    }

    return (
      <div key={field.key} className="space-y-1.5">
        <Label htmlFor={fieldId}>{field.label}</Label>
        <Input id={fieldId} disabled={readOnly} placeholder={field.placeholder} value={value} onChange={(event) => onUpdateNode({ config: { [field.key]: event.target.value } })} />
      </div>
    );
  }

  const meta = node ? nodeKindMeta(node.data.kind) : null;

  return (
    <Card className="gap-0 overflow-hidden py-0" data-cy="inspector">
      <CardHeader className="flex-row items-center justify-between gap-2 border-b px-4 py-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">SETTINGS</CardTitle>
        {edge ? (
          <Badge variant="outline" className="text-2xs">Path</Badge>
        ) : node && meta ? (
          <Badge variant="outline" className="text-2xs" style={{ color: meta.color }}>{meta.label}</Badge>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-3 p-4">
        {run ? (
          <div data-cy="run-inspector" className="bg-muted/40 space-y-1 rounded-lg border p-2.5 text-xs">
            <p className="font-medium">Run {run.id.slice(0, 8)} · v{run.version}</p>
            <p className="text-muted-foreground">
              {humanize(run.status)} · phase {humanize(run.phase)}
            </p>
            <p className="text-muted-foreground">Started {formatDateTime(run.created_at)}</p>
            {run.interaction_id ? (
              <Link data-cy="run-replay-link" href={`/app/interactions/${run.interaction_id}`} className="text-brand-text inline-flex items-center gap-1 font-medium hover:underline">
                Open conversation replay <ExternalLink size={11} />
              </Link>
            ) : (
              <p className="text-muted-foreground">Not linked to a conversation.</p>
            )}
          </div>
        ) : null}
        {runStep ? (
          <div data-cy="run-step" className="space-y-1 rounded-lg border p-2.5 text-xs">
            <p className="font-medium">This step: {humanize(runStep.state)}</p>
            <p className="text-muted-foreground">
              {runStep.started_at ? `Started ${formatDateTime(runStep.started_at)}` : "Start time not recorded"}
              {runStep.finished_at ? ` · finished ${formatDateTime(runStep.finished_at)}` : ""}
            </p>
            {runStep.exit_reason ? <p>Agent exit: {humanize(runStep.exit_reason)}</p> : null}
            {runStep.error ? <p className="text-critical">{runStep.error}</p> : null}
          </div>
        ) : null}
        {selectedCount > 1 ? (
          <div data-cy="multi-selection" className="space-y-2">
            <p className="text-sm font-medium">{selectedCount} steps selected</p>
            <p className="text-muted-foreground text-xs">Drag any of them to move the group. ⌘C / ⌘V copies, Delete removes.</p>
            {!readOnly ? (
              <div className="grid gap-2">
                <Button variant="outline" size="sm" onClick={onDuplicate}>
                  <Copy size={13} /> Duplicate {selectedCount} steps
                </Button>
                <Button variant="ghost" size="sm" className="text-destructive" onClick={onDelete}>
                  <Trash2 size={13} /> Delete {selectedCount} steps
                </Button>
              </div>
            ) : null}
          </div>
        ) : edge ? (
          <>
            <div className="space-y-1.5">
              <Label>Path label</Label>
              <EdgeLabelPicker key={edge.id} label={String(edge.label ?? "")} sourceKind={edgeSourceKind} disabled={readOnly} onChange={onUpdateEdgeLabel} />
            </div>
            <p className="text-muted-foreground text-2xs">Labels decide which path the run takes after this step. You can also click the label on the line.</p>
          </>
        ) : node ? (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="selected-node">Node label</Label>
              <Input id="selected-node" disabled={readOnly} value={node.data.label} onChange={(event) => onUpdateNode({ label: event.target.value })} />
            </div>
            {kindConfigFields[node.data.kind].map((field) => renderField(field))}
            {!LIVE_KINDS.has(node.data.kind) ? (
              <div className="text-muted-foreground flex items-start gap-2 rounded-lg border px-2.5 py-2 text-2xs">
                <CircleAlert size={13} className="mt-0.5 shrink-0" />
                This step is not fully wired at runtime yet.
              </div>
            ) : (
              <p className="text-muted-foreground text-2xs">These fields are used when the workflow runs.</p>
            )}
            {!readOnly ? (
              <>
                {node.data.kind !== "trigger" ? (
                  <Button data-cy="duplicate-step" variant="outline" size="sm" className="w-full" onClick={onDuplicate}>
                    <Copy size={13} /> Duplicate step
                  </Button>
                ) : null}
                <Button data-cy="delete-step" variant="ghost" size="sm" className="text-destructive w-full" onClick={onDelete}>
                  Delete this step
                </Button>
              </>
            ) : null}
          </>
        ) : (
          <p className="text-muted-foreground text-sm">
            {readOnly
              ? "Select a step to see its settings."
              : "Select a step to edit it, or click a line’s label to name that path. Shift-click or Shift-drag selects several steps."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
