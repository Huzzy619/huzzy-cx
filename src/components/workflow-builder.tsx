"use client";

import "@xyflow/react/dist/style.css";
import {
  addEdge,
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
} from "@xyflow/react";
import {
  ArrowLeft,
  Check,
  CircleAlert,
  CircleX,
  Play,
  Plus,
  RotateCcw,
  Copy,
  LayoutGrid,
  PanelLeft,
  PanelRight,
  Redo2,
  Save,
  Search,
  Undo2,
  ShieldCheck,
  Sparkles,
  StepForward,
  Workflow as WorkflowIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { WorkflowNodeCard } from "@/components/workflow-node";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import {
  edgeLabelOptionsFor,
  issueNodeIds,
  kindConfigFields,
  nodeKindMeta,
  validateWorkflow,
  type ConfigFieldDef,
  type ConfigOption,
  type NodeKind,
  type ValidationIssue,
  type WorkflowDefinitionRecord,
  type WorkflowNode,
  type WorkflowNodeData,
  type WorkflowRunRecord,
} from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

const nodeTypes = { cx: WorkflowNodeCard };

const CUSTOM_VALUE = "__custom__";
const EMPTY_VALUE = "__empty__";

const LIVE_KINDS = new Set<NodeKind>([
  "trigger",
  "agent",
  "condition",
  "timer",
  "jev",
  "action",
  "approval",
  "human",
  "end",
]);

let nodeCounter = 100;

function documentOf(nodes: WorkflowNode[], edges: Edge[]) {
  return {
    schema_version: 1,
    nodes: nodes.map((node) => ({
      id: node.id,
      type: "cx" as const,
      position: node.position,
      data: {
        kind: node.data.kind,
        label: node.data.label,
        config: node.data.config,
      },
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      ...(edge.label ? { label: String(edge.label) } : {}),
    })),
  };
}

const COL = 255;
const ROW = 120;

/** Left-to-right layout from the trigger; unreachable steps go in a final column. */
function tidyPositions(nodes: WorkflowNode[], edges: Edge[]) {
  const depth = new Map<string, number>();
  const trigger = nodes.find((node) => node.data.kind === "trigger") ?? nodes[0];
  if (trigger) {
    depth.set(trigger.id, 0);
    const queue = [trigger.id];
    while (queue.length) {
      const current = queue.shift() as string;
      for (const edge of edges) {
        if (edge.source === current && !depth.has(edge.target)) {
          depth.set(edge.target, (depth.get(current) ?? 0) + 1);
          queue.push(edge.target);
        }
      }
    }
  }
  const maxDepth = Math.max(0, ...depth.values());
  const rows = new Map<number, number>();
  const positions = new Map<string, { x: number; y: number }>();
  for (const node of nodes) {
    const d = depth.get(node.id) ?? maxDepth + 1;
    const row = rows.get(d) ?? 0;
    rows.set(d, row + 1);
    positions.set(node.id, { x: 80 + d * COL, y: 80 + row * ROW });
  }
  return positions;
}

type Snap = { nodes: WorkflowNode[]; edges: Edge[] };
type RunState = "active" | "done" | "failed";

/** Pick the next sensible label when a new line leaves a branching step. */
function defaultEdgeLabel(source: WorkflowNode | undefined, edges: Edge[]): string {
  if (!source) return "";
  const used = new Set(edges.filter((edge) => edge.source === source.id).map((edge) => String(edge.label ?? "")));
  if (source.data.kind === "condition") return used.has("true") ? "false" : "true";
  if (source.data.kind === "agent") {
    const exits = (source.data.config.exit_on || "").split(",").map((part) => part.trim()).filter(Boolean);
    return exits.find((exit) => !used.has(exit)) ?? "";
  }
  if (source.data.kind === "approval") return used.has("") ? "rejected" : "";
  return "";
}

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
function ConditionBuilder({ value, onChange }: { value: string; onChange: (next: string) => void }) {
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
        <Input value={value} placeholder="state.amount <= 10000" onChange={(event) => onChange(event.target.value)} aria-label="Condition expression" />
      ) : (
        <div className="space-y-2">
          <Input list="condition-fields" value={parts.field} placeholder="field, e.g. amount" aria-label="Field" onChange={(event) => update({ field: event.target.value })} />
          <datalist id="condition-fields">
            {CONDITION_FIELDS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          <Select value={parts.operator} onValueChange={(next) => update({ operator: next })}>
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
          <Input value={parts.operand} placeholder="value, e.g. 10000" aria-label="Value" onChange={(event) => update({ operand: event.target.value })} />
        </div>
      )}
      <p className="text-muted-foreground text-[11px]" data-cy="condition-readout">
        {value.trim() ? <>Reads as: <code className="bg-muted rounded px-1">{value}</code></> : "Pick a field, a comparison and a value. The other path is “false”."}
      </p>
      <button type="button" className="text-brand text-xs hover:underline" onClick={() => setRaw((current) => !current)}>
        {raw ? "Use the builder" : "Edit as text"}
      </button>
    </div>
  );
}

function PublishDialog({
  open,
  name,
  nextVersion,
  scope,
  warnings,
  onConfirm,
  onClose,
}: {
  open: boolean;
  name: string;
  nextVersion: number;
  scope: string;
  warnings: ValidationIssue[];
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent data-cy="publish-dialog">
        <DialogHeader>
          <DialogTitle>Publish “{name}” as v{nextVersion}?</DialogTitle>
          <DialogDescription>This puts the workflow in front of customers.</DialogDescription>
        </DialogHeader>
        <dl className="space-y-2 rounded-lg border p-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">New version</dt>
            <dd className="font-medium">v{nextVersion}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Applies to</dt>
            <dd className="font-medium">{scope === "any" ? "Any channel" : scope}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Blocking issues</dt>
            <dd className="font-medium text-emerald-600 dark:text-emerald-400">None</dd>
          </div>
        </dl>
        {warnings.length ? (
          <div className="space-y-1 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
            <p className="font-medium">{warnings.length} warning{warnings.length > 1 ? "s" : ""} (you can still publish)</p>
            <ul className="list-disc space-y-0.5 pl-5 text-xs">
              {warnings.slice(0, 4).map((issue, index) => (
                <li key={index}>{issue.message}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <p className="text-muted-foreground text-sm">
          v{nextVersion} replaces the live version for <b>new</b> conversations. Conversations already in progress keep the version they started with.
        </p>
        <DialogFooter>
          <Button autoFocus variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button data-cy="publish-confirm" onClick={onConfirm}>
            Publish v{nextVersion}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type TemplateKey = "agent" | "verify";

function buildTemplate(key: TemplateKey, agentVersion: string) {
  const mk = (id: string, kind: NodeKind, label: string, config: Record<string, string>, col: number, row = 0): WorkflowNode => ({
    id,
    type: "cx",
    position: { x: 80 + col * COL, y: 80 + row * ROW },
    data: { kind, label, config },
  });
  const edge = (source: string, target: string, label = ""): Edge => ({ id: `e-${source}-${target}`, source, target, label });
  const agent = mk("t-agent", "agent", "AI agent", { agent_version_id: agentVersion, channel: "voice", exit_on: "end_interaction,handoff,fallback" }, key === "verify" ? 2 : 1);
  const trigger = mk("t-trigger", "trigger", "Inbound call", { event: "inbound.voice" }, 0);
  const done = mk("t-end", "end", "Resolved", { outcome: "resolved" }, key === "verify" ? 3 : 2);
  const escalate = mk("t-escalate", "end", "Escalated", { outcome: "escalated" }, key === "verify" ? 3 : 2, 1);
  if (key === "verify") {
    const verify = mk("t-verify", "verify", "Verify identity", { method: "otp" }, 1);
    return {
      nodes: [trigger, verify, agent, done, escalate],
      edges: [edge("t-trigger", "t-verify"), edge("t-verify", "t-agent"), edge("t-agent", "t-end", "end_interaction"), edge("t-agent", "t-escalate", "fallback")],
    };
  }
  return {
    nodes: [trigger, agent, done, escalate],
    edges: [edge("t-trigger", "t-agent"), edge("t-agent", "t-end", "end_interaction"), edge("t-agent", "t-escalate", "fallback")],
  };
}

function BuilderCanvas({ definitionId, runId }: { definitionId: string; runId?: string }) {
  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selected, setSelected] = useState("");
  const [selectedEdgeId, setSelectedEdgeId] = useState("");
  const [agentOptions, setAgentOptions] = useState<ConfigOption[]>([]);
  const [queueOptions, setQueueOptions] = useState<ConfigOption[]>([]);
  const [customFieldKeys, setCustomFieldKeys] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState("");
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [validationRun, setValidationRun] = useState(false);
  const [serverIssues, setServerIssues] = useState<ValidationIssue[] | null>(null);
  const [runPath, setRunPath] = useState<string[]>([]);
  const [runLog, setRunLog] = useState<string[]>([]);
  const [definition, setDefinition] = useState<WorkflowDefinitionRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const { fitView, setCenter, screenToFlowPosition } = useReactFlow();
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const edgesRef = useRef(edges);
  edgesRef.current = edges;
  const past = useRef<Snap[]>([]);
  const future = useRef<Snap[]>([]);
  const lastEdit = useRef(0);
  const clip = useRef<WorkflowNode | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [, setHistoryTick] = useState(0);
  const [showLibrary, setShowLibrary] = useState(true);
  const [showSettings, setShowSettings] = useState(true);
  const [libQuery, setLibQuery] = useState("");
  const [savedSig, setSavedSig] = useState("");
  const [runNodeStates, setRunNodeStates] = useState<Record<string, RunState>>({});
  const pushHistory = useCallback(() => {
    past.current.push({ nodes: nodesRef.current, edges: edgesRef.current });
    if (past.current.length > 60) past.current.shift();
    future.current = [];
    setHistoryTick((tick) => tick + 1);
  }, []);
  const refit = useCallback(() => {
    window.setTimeout(() => void fitView({ padding: 0.12, maxZoom: 1, duration: 300 }), 80);
  }, [fitView]);
  const onConnect = useCallback(
    (connection: Connection) => {
      pushHistory();
      const source = nodesRef.current.find((node) => node.id === connection.source);
      const label = defaultEdgeLabel(source, edgesRef.current);
      setEdges((current) => addEdge({ ...connection, label }, current));
    },
    [pushHistory, setEdges],
  );

  useEffect(() => {
    let cancelled = false;
    async function loadResources() {
      try {
        const [agents, centres] = await Promise.all([
          tenantPage<{ id: string; name: string; active_version_id?: string | null }>(
            "/voice-agents",
          ),
          tenantPage<{ id: string; name: string }>("/contact-centres"),
        ]);
        if (cancelled) return;
        setAgentOptions(
          agents
            .filter((agent) => agent.active_version_id)
            .map((agent) => ({
              value: String(agent.active_version_id),
              label: agent.name,
            })),
        );
        const nested = await Promise.all(
          centres.map(async (centre) => {
            const queues = await tenantPage<{ id: string; name: string }>(
              `/contact-centres/${centre.id}/queues`,
            );
            return queues.map((queue) => ({
              value: queue.id,
              label: centres.length > 1 ? `${centre.name} · ${queue.name}` : queue.name,
            }));
          }),
        );
        if (!cancelled) setQueueOptions(nested.flat());
      } catch {
        if (!cancelled) {
          setAgentOptions([]);
          setQueueOptions([]);
        }
      }
    }
    void loadResources();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const row = await tenantApi<WorkflowDefinitionRecord>(
          `/workflows/definitions/${definitionId}`,
        );
        if (cancelled) return;
        setDefinition(row);
        const draftNodes = (row.draft?.nodes ?? []).map((node) => ({
          ...node,
          type: "cx" as const,
          data: {
            kind: node.data.kind,
            label: node.data.label,
            config: node.data.config ?? {},
          },
        }));
        setNodes(draftNodes);
        setEdges(row.draft?.edges ?? []);
        setSavedSig(JSON.stringify(documentOf(draftNodes, (row.draft?.edges ?? []) as Edge[])));
        setSelected(draftNodes[0]?.id ?? "");
        if (runId) {
          const run = await tenantApi<WorkflowRunRecord>(`/workflows/runs/${runId}`);
          if (!cancelled) {
            const states: Record<string, RunState> = {};
            for (const item of run.nodes ?? []) {
              states[item.node_id] = ["failed", "error"].includes(item.status) ? "failed" : ["succeeded", "completed", "done"].includes(item.status) ? "done" : "active";
            }
            if (run.node_id && !states[run.node_id]) states[run.node_id] = run.status === "failed" ? "failed" : "active";
            setRunNodeStates(states);
            if (run.node_id) setRunPath([run.node_id]);
          }
        }
      } catch (caught) {
        if (!cancelled) {
          setToast(caught instanceof ApiError ? caught.message : "Could not load this workflow.");
        }
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [definitionId, runId, setEdges, setNodes]);

  const issues = useMemo(() => validateWorkflow(nodes, edges), [nodes, edges]);
  const shownIssues = serverIssues ?? issues;
  const errors = shownIssues.filter((issue) => issue.severity === "error");
  const problemsByNode = useMemo(() => {
    const map = new Map<string, ValidationIssue[]>();
    for (const issue of shownIssues) {
      if (issue.severity === "info") continue;
      for (const id of issueNodeIds(issue, nodes)) map.set(id, [...(map.get(id) ?? []), issue]);
    }
    return map;
  }, [shownIssues, nodes]);
  const displayNodes = useMemo(
    () =>
      nodes.map((node) => {
        const pathIndex = runPath.indexOf(node.id);
        const walk: RunState | undefined = pathIndex === -1 ? undefined : pathIndex === runPath.length - 1 ? "active" : "done";
        return { ...node, data: { ...node.data, problems: problemsByNode.get(node.id) ?? [], runState: runNodeStates[node.id] ?? walk } };
      }),
    [nodes, problemsByNode, runPath, runNodeStates],
  );
  const displayEdges = useMemo(
    () => edges.map((edge) => ({ ...edge, animated: runPath.includes(edge.source) && runPath.includes(edge.target) })),
    [edges, runPath],
  );
  const signature = useMemo(() => JSON.stringify(documentOf(nodes, edges)), [nodes, edges]);
  const dirty = loaded && savedSig !== "" && signature !== savedSig;
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function focusNode(id: string) {
    const node = nodes.find((item) => item.id === id);
    if (!node) return;
    setSelected(id);
    setSelectedEdgeId("");
    void setCenter(node.position.x + 100, node.position.y + 50, { zoom: 1, duration: 300 });
  }
  const selectedNode = nodes.find((node) => node.id === selected) ?? null;
  const selectedEdge = edges.find((edge) => edge.id === selectedEdgeId) ?? null;
  const selectedEdgeSourceKind =
    (selectedEdge
      ? nodes.find((node) => node.id === selectedEdge.source)?.data.kind
      : null) ?? null;
  const edgeLabelChoices = edgeLabelOptionsFor(selectedEdgeSourceKind);

  function addNode(kind: NodeKind, at?: { x: number; y: number }) {
    // Never edit before the saved draft has loaded: the load would overwrite the new step.
    if (!loaded) return;
    pushHistory();
    const id = `node-${nodeCounter++}`;
    const meta = nodeKindMeta(kind);
    const defaults = Object.fromEntries(kindConfigFields[kind].map((field) => [field.key, ""]));
    if (kind === "agent") {
      defaults.channel = "voice";
      defaults.exit_on = "end_interaction,handoff,fallback";
    }
    if (kind === "trigger") {
      defaults.event = "inbound.voice";
    }
    if (kind === "end") {
      defaults.outcome = "resolved";
    }
    if (kind === "verify") {
      defaults.method = "otp";
    }
    // Place the new step after the selected one (or the last one) and avoid overlaps.
    const anchor = nodes.find((node) => node.id === selected) ?? nodes[nodes.length - 1];
    let x = at ? at.x : anchor ? anchor.position.x + COL : 80;
    let y = at ? at.y : anchor ? anchor.position.y : 160;
    if (!at) while (nodes.some((node) => Math.abs(node.position.x - x) < COL - 40 && Math.abs(node.position.y - y) < ROW - 30)) y += ROW;
    setNodes((current) => [...current, { id, type: "cx", position: { x, y }, data: { kind, label: meta.label, config: defaults } }]);
    // Auto-connect so the flow reads left to right without manual wiring.
    const canLink = !at && anchor && anchor.data.kind !== "end" && kind !== "trigger";
    if (canLink) {
      setEdges((current) => addEdge({ id: `e-${anchor.id}-${id}`, source: anchor.id, target: id, label: defaultEdgeLabel(anchor, edgesRef.current) }, current));
    }
    setSelected(id);
    setSelectedEdgeId("");
    setToast(canLink ? `${meta.label} added and connected after “${anchor.data.label}”.` : `${meta.label} added.`);
    if (!at) refit();
  }

  function tidyUp() {
    pushHistory();
    const positions = tidyPositions(nodes, edges);
    setNodes((current) => current.map((node) => ({ ...node, position: positions.get(node.id) ?? node.position })));
    refit();
  }

  function applyTemplate(key: TemplateKey) {
    pushHistory();
    const agentVersion = agentOptions[0]?.value ?? "";
    const template = buildTemplate(key, agentVersion);
    setNodes(template.nodes);
    setEdges(template.edges);
    setSelected(template.nodes.find((node) => node.data.kind === "agent")?.id ?? "");
    setToast(agentVersion ? "Starter flow added. Adjust any step, then Validate." : "Starter flow added. Publish a voice agent, then choose it on the agent step.");
    refit();
  }

  function touchHistory() {
    // Group rapid typing into one undo step.
    if (Date.now() - lastEdit.current > 1200) pushHistory();
    lastEdit.current = Date.now();
  }

  function undo() {
    const previous = past.current.pop();
    if (!previous) return;
    future.current.push({ nodes: nodesRef.current, edges: edgesRef.current });
    setNodes(previous.nodes);
    setEdges(previous.edges);
    setHistoryTick((tick) => tick + 1);
  }

  function redo() {
    const next = future.current.pop();
    if (!next) return;
    past.current.push({ nodes: nodesRef.current, edges: edgesRef.current });
    setNodes(next.nodes);
    setEdges(next.edges);
    setHistoryTick((tick) => tick + 1);
  }

  function copySelected() {
    const node = nodesRef.current.find((item) => item.id === selected);
    if (!node || node.data.kind === "trigger") return false;
    clip.current = node;
    return true;
  }

  function pasteClipboard() {
    const node = clip.current;
    if (!node) return;
    pushHistory();
    const id = `node-${nodeCounter++}`;
    setNodes((current) => [
      ...current.map((item) => ({ ...item, selected: false })),
      { ...node, id, selected: true, position: { x: node.position.x + 40, y: node.position.y + 70 }, data: { ...node.data, label: `${node.data.label} copy`, config: { ...node.data.config } } },
    ]);
    setSelected(id);
    setToast("Step duplicated.");
  }

  function duplicateSelected() {
    if (copySelected()) pasteClipboard();
  }

  function removeSelectedStep() {
    pushHistory();
    setNodes((current) => current.filter((node) => node.id !== selected));
    setEdges((current) => current.filter((edge) => edge.source !== selected && edge.target !== selected));
    setSelected("");
  }

  const handlers = useRef({ undo, redo, copySelected, pasteClipboard, duplicateSelected });
  handlers.current = { undo, redo, copySelected, pasteClipboard, duplicateSelected };
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (target?.closest("[role=dialog]")) return;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (mod && key === "z") {
        event.preventDefault();
        if (event.shiftKey) handlers.current.redo();
        else handlers.current.undo();
      } else if (mod && key === "y") {
        event.preventDefault();
        handlers.current.redo();
      } else if (mod && key === "c") {
        handlers.current.copySelected();
      } else if (mod && key === "v") {
        event.preventDefault();
        handlers.current.pasteClipboard();
      } else if (mod && key === "d") {
        event.preventDefault();
        handlers.current.duplicateSelected();
      } else if (!mod && event.key === "/") {
        event.preventDefault();
        setShowLibrary(true);
        window.setTimeout(() => searchRef.current?.focus(), 0);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function updateNode(patch: Partial<WorkflowNodeData>) {
    touchHistory();
    setNodes((current) =>
      current.map((node) =>
        node.id === selected
          ? {
              ...node,
              data: {
                ...node.data,
                ...patch,
                config: { ...node.data.config, ...(patch.config ?? {}) },
              },
            }
          : node,
      ),
    );
  }

  function updateEdgeLabel(label: string) {
    touchHistory();
    setEdges((current) =>
      current.map((edge) => (edge.id === selectedEdgeId ? { ...edge, label } : edge)),
    );
  }

  function resourceOptions(field: ConfigFieldDef): ConfigOption[] {
    if (field.resource === "agent_version") return agentOptions;
    if (field.resource === "queue") return queueOptions;
    return field.options ?? [];
  }

  function toggleMultiValue(key: string, option: string, checked: boolean) {
    if (!selectedNode) return;
    const current = String(selectedNode.data.config[key] || "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const next = checked
      ? Array.from(new Set([...current, option]))
      : current.filter((part) => part !== option);
    updateNode({ config: { [key]: next.join(",") } });
  }

  function renderConfigField(field: ConfigFieldDef) {
    if (!selectedNode) return null;
    const value = selectedNode.data.config[field.key] ?? "";
    const options = resourceOptions(field);
    const fieldId = `cfg-${field.key}`;
    if (selectedNode.data.kind === "condition" && field.key === "expression") {
      return <ConditionBuilder key={`${selectedNode.id}-expression`} value={value} onChange={(next) => updateNode({ config: { expression: next } })} />;
    }
    const usingCustom =
      Boolean(field.allowCustom) &&
      (customFieldKeys[`${selectedNode.id}:${field.key}`] ||
        (Boolean(value) && !options.some((option) => option.value === value)));

    if (field.control === "multi" && field.options) {
      const selectedValues = new Set(
        value
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean),
      );
      return (
        <div key={field.key} className="space-y-1.5">
          <Label>{field.label}</Label>
          <div className="space-y-1.5 rounded-lg border px-2.5 py-2">
            {field.options.map((option) => (
              <label key={option.value} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedValues.has(option.value)}
                  onChange={(event) =>
                    toggleMultiValue(field.key, option.value, event.target.checked)
                  }
                />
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
            value={usingCustom ? CUSTOM_VALUE : value || undefined}
            onValueChange={(next) => {
              if (next === CUSTOM_VALUE) {
                setCustomFieldKeys((current) => ({
                  ...current,
                  [`${selectedNode.id}:${field.key}`]: true,
                }));
                return;
              }
              setCustomFieldKeys((current) => {
                const copy = { ...current };
                delete copy[`${selectedNode.id}:${field.key}`];
                return copy;
              });
              updateNode({ config: { [field.key]: next } });
            }}
          >
            <SelectTrigger id={fieldId} className="w-full">
              <SelectValue
                placeholder={
                  field.control === "resource"
                    ? options.length
                      ? "Select…"
                      : "None available yet"
                    : "Select…"
                }
              />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
              {field.allowCustom ? (
                <SelectItem value={CUSTOM_VALUE}>Custom…</SelectItem>
              ) : null}
            </SelectContent>
          </Select>
          {usingCustom ? (
            <Input
              value={value}
              placeholder={field.placeholder || "Enter a custom value"}
              onChange={(event) => updateNode({ config: { [field.key]: event.target.value } })}
            />
          ) : null}
          {field.control === "resource" && field.resource === "agent_version" && !options.length ? (
            <p className="text-muted-foreground text-[11px]">
              Publish a voice agent first, then pick it here.
            </p>
          ) : null}
          {field.control === "resource" && field.resource === "queue" && !options.length ? (
            <p className="text-muted-foreground text-[11px]">
              Create a queue under Supervisor before escalating here.
            </p>
          ) : null}
        </div>
      );
    }

    return (
      <div key={field.key} className="space-y-1.5">
        <Label htmlFor={fieldId}>{field.label}</Label>
        <Input
          id={fieldId}
          placeholder={field.placeholder}
          value={value}
          onChange={(event) => updateNode({ config: { [field.key]: event.target.value } })}
        />
      </div>
    );
  }

  async function validateGraph() {
    setValidationRun(true);
    try {
      await saveDraft();
      const result = await tenantApi<{ ok: boolean; issues: ValidationIssue[] }>(
        `/workflows/definitions/${definitionId}/validate`,
        { method: "POST" },
      );
      setServerIssues(result.issues);
      const blocking = result.issues.filter((issue) => issue.severity === "error");
      setToast(
        blocking.length === 0
          ? "Server validation passed."
          : `${blocking.length} blocking issue(s) must be resolved before publishing.`,
      );
    } catch (caught) {
      setToast(caught instanceof ApiError ? caught.message : "Validation failed.");
    }
  }

  async function saveDraft() {
    const saved = await tenantApi<WorkflowDefinitionRecord>(
      `/workflows/definitions/${definitionId}/draft`,
      {
        method: "PUT",
        body: JSON.stringify(documentOf(nodes, edges)),
      },
    );
    setDefinition(saved);
    setSavedSig(signature);
    return saved;
  }

  async function publishGraph() {
    setConfirmPublish(false);
    try {
      await saveDraft();
      const result = await tenantApi<{ ok: boolean; issues: ValidationIssue[]; version?: number }>(
        `/workflows/definitions/${definitionId}/publish`,
        { method: "POST" },
      );
      setValidationRun(true);
      setServerIssues(result.issues);
      if (!result.ok) {
        setToast("Publish was refused. See the validation panel.");
        return;
      }
      const row = await tenantApi<WorkflowDefinitionRecord>(
        `/workflows/definitions/${definitionId}`,
      );
      setDefinition(row);
      setToast(`Published version ${result.version}.`);
    } catch (caught) {
      setToast(caught instanceof ApiError ? caught.message : "Publish failed.");
    }
  }

  function stepRun(history: string[], path: string[]) {
    const currentId = path[path.length - 1];
    const node = nodes.find((item) => item.id === currentId);
    if (!node) return { history, path };
    const meta = nodeKindMeta(node.data.kind);
    const next = edges.find((edge) => edge.source === currentId);
    const historyNext = [
      ...history,
      `${meta.label}: ${node.data.label}${next?.label ? ` → ${String(next.label)}` : ""}`,
    ];
    if (!next) return { history: historyNext, path };
    return { history: historyNext, path: [...path, next.target] };
  }

  function startRun() {
    const trigger = nodes.find((node) => node.data.kind === "trigger");
    if (!trigger) return;
    const { history, path } = stepRun([], [trigger.id]);
    setRunLog(history);
    setRunPath(path);
    setSelected(path[path.length - 1]);
  }

  function stepOnce() {
    if (runPath.length === 0) {
      startRun();
      return;
    }
    const { history, path } = stepRun(runLog, runPath);
    setRunLog(history);
    setRunPath(path);
    setSelected(path[path.length - 1]);
  }

  function resetRun() {
    setRunLog([]);
    setRunPath([]);
  }

  const configFields = selectedNode ? kindConfigFields[selectedNode.data.kind] : [];

  return (
    <>
      <div className="space-y-4">
        <div>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground -ml-2 mb-2 w-fit"
            asChild
          >
            <Link href="/app/designer/workflows">
              <ArrowLeft size={14} /> Workflows
            </Link>
          </Button>
          <PageHeader
            className="mb-0"
            title={definition?.name ?? (loaded ? "Workflow" : "Loading workflow")}
            description={
              definition
                ? `${definition.channel_scope} · ${definition.trigger || "No trigger published yet"}`
                : "Loading the saved draft"
            }
            actions={
              <div className="flex flex-wrap gap-2">
                <div className="flex gap-1" role="group" aria-label="History">
                  <Button data-cy="undo" variant="outline" size="icon-sm" onClick={undo} disabled={past.current.length === 0} title="Undo (Ctrl/⌘ Z)" aria-label="Undo">
                    <Undo2 size={14} />
                  </Button>
                  <Button data-cy="redo" variant="outline" size="icon-sm" onClick={redo} disabled={future.current.length === 0} title="Redo (Ctrl/⌘ Shift Z)" aria-label="Redo">
                    <Redo2 size={14} />
                  </Button>
                </div>
                <div className="flex gap-1" role="group" aria-label="Panels">
                  <Button data-cy="toggle-library" variant={showLibrary ? "secondary" : "outline"} size="icon-sm" onClick={() => setShowLibrary((v) => !v)} aria-pressed={showLibrary} title="Show or hide the step library" aria-label="Toggle step library">
                    <PanelLeft size={14} />
                  </Button>
                  <Button data-cy="toggle-settings" variant={showSettings ? "secondary" : "outline"} size="icon-sm" onClick={() => setShowSettings((v) => !v)} aria-pressed={showSettings} title="Show or hide the step settings" aria-label="Toggle step settings">
                    <PanelRight size={14} />
                  </Button>
                </div>
                <Button data-cy="tidy-up" variant="outline" size="sm" onClick={tidyUp} disabled={nodes.length < 2} title="Arrange steps left to right">
                  <LayoutGrid size={13} /> Tidy up
                </Button>
                <Button
                  data-cy="workflow-save-draft"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void saveDraft()
                      .then(() => setToast("Draft saved."))
                      .catch((caught) =>
                        setToast(caught instanceof ApiError ? caught.message : "Could not save the draft."),
                      );
                  }}
                >
                  <Save size={13} /> Save draft
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/app/designer/workflows/${definitionId}/runs`}>Run history</Link>
                </Button>
                <Button data-cy="workflow-validate" variant="outline" size="sm" onClick={validateGraph}>
                  <Check size={13} /> Validate
                </Button>
                <Button
                  data-cy="workflow-publish"
                  size="sm"
                  disabled={errors.length > 0}
                  onClick={() => setConfirmPublish(true)}
                  title={errors.length > 0 ? "Resolve validation errors first" : undefined}
                >
                  Publish
                </Button>
              </div>
            }
          />
          <div className="mt-2 flex items-center gap-2">
            <WorkflowIcon size={15} className="text-muted-foreground" />
            <Badge variant="secondary" className="rounded-md text-[10px] tracking-wide">
              {definition?.published_version
                ? `PUBLISHED v${definition.published_version}`
                : "DRAFT"}
            </Badge>
            <span data-cy="save-state" className={cn("text-xs", dirty ? "font-medium text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
              {dirty ? "Unsaved changes" : loaded ? "All changes saved" : ""}
            </span>
          </div>
        </div>

        {definition?.published_version ? (
          <p data-cy="published-note" className="text-muted-foreground rounded-lg border px-3 py-2 text-xs">
            Version {definition.published_version} is live. What you change here is saved to a draft and doesn’t affect live conversations until you publish again.
          </p>
        ) : null}

        {errors.length > 0 ? (
          <div role="alert" className="rounded-xl border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-900 dark:text-red-200">
            <div className="flex items-start gap-2">
              <CircleX size={14} className="mt-0.5 shrink-0" />
              <b>
                {errors.length} thing{errors.length > 1 ? "s" : ""} to fix before you can publish
              </b>
            </div>
            <ul className="mt-2 space-y-1 pl-6">
              {errors.slice(0, 4).map((issue, index) => {
                const target = issueNodeIds(issue, nodes)[0];
                return (
                  <li key={index} className="flex flex-wrap items-baseline gap-x-2">
                    <span>{issue.message}</span>
                    {target ? (
                      <button type="button" className="font-medium underline underline-offset-2" onClick={() => focusNode(target)}>
                        Show step
                      </button>
                    ) : null}
                  </li>
                );
              })}
              {errors.length > 4 ? <li className="opacity-80">…and {errors.length - 4} more in the checks panel below.</li> : null}
            </ul>
          </div>
        ) : null}

        <div
          className={cn(
            "grid gap-4",
            showLibrary && showSettings
              ? "lg:grid-cols-[220px_minmax(0,1fr)_260px]"
              : showLibrary
                ? "lg:grid-cols-[220px_minmax(0,1fr)]"
                : showSettings
                  ? "lg:grid-cols-[minmax(0,1fr)_260px]"
                  : "lg:grid-cols-1",
          )}
        >
          {showLibrary ? (
          <Card data-cy="step-library" className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b px-4 py-3">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">
                STEPS
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-3">
              <div className="relative">
                <Search size={13} className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2" aria-hidden />
                <Input
                  ref={searchRef}
                  data-cy="library-search"
                  value={libQuery}
                  onChange={(event) => setLibQuery(event.target.value)}
                  placeholder="Search steps… ( / )"
                  aria-label="Search steps"
                  className="h-8 pl-8 text-xs"
                />
              </div>
              <p className="text-muted-foreground text-xs">
                Click a step to add it after the selected one and connect it, or drag it onto the canvas.
              </p>
              {(["Flow", "Conversation", "Logic", "Actions"] as const).map((group) => (
                <div key={group} className="space-y-1.5">
                  <p className="text-muted-foreground text-[10px] font-semibold tracking-wide uppercase">
                    {group}
                  </p>
                  {(
                    [
                      "trigger",
                      "agent",
                      "question",
                      "verify",
                      "condition",
                      "timer",
                      "jev",
                      "action",
                      "approval",
                      "human",
                      "subgraph",
                      "end",
                    ] as NodeKind[]
                  )
                    .filter((kind) => nodeKindMeta(kind).group === group)
                    .filter((kind) => {
                      const q = libQuery.trim().toLowerCase();
                      if (!q) return true;
                      const meta = nodeKindMeta(kind);
                      return `${meta.label} ${meta.description} ${kind}`.toLowerCase().includes(q);
                    })
                    .map((kind) => {
                      const meta = nodeKindMeta(kind);
                      const live = LIVE_KINDS.has(kind);
                      return (
                        <button
                          key={kind}
                          type="button"
                          data-cy={`add-${kind}`}
                          disabled={!loaded}
                          draggable={loaded}
                          onDragStart={(event) => {
                            event.dataTransfer.setData("application/x-kora-node", kind);
                            event.dataTransfer.effectAllowed = "move";
                          }}
                          className="hover:bg-muted/60 flex w-full cursor-grab items-center gap-2 rounded-lg border px-2 py-2 text-left transition-colors active:cursor-grabbing"
                          onClick={() => addNode(kind)}
                        >
                          <span
                            className="grid size-6 shrink-0 place-items-center rounded-md text-xs"
                            style={{ color: meta.color, background: `${meta.color}18` }}
                          >
                            {meta.glyph}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <span className="block text-xs font-semibold">{meta.label}</span>
                              {!live ? (
                                <Badge variant="outline" className="text-[9px] px-1 py-0" title="You can place this step, but it doesn’t run yet.">
                                  Not live yet
                                </Badge>
                              ) : null}
                            </span>
                            <span className="text-muted-foreground block truncate text-[10px]">
                              {meta.description}
                            </span>
                          </span>
                          <Plus size={14} className="text-muted-foreground shrink-0" />
                        </button>
                      );
                    })}
                </div>
              ))}
              <div className="text-muted-foreground flex items-start gap-1.5 border-t pt-3 text-[11px]">
                <ShieldCheck size={13} className="mt-0.5 shrink-0" />
                Provider credentials and unrestricted tools are never shown here.
              </div>
            </CardContent>
          </Card>
          ) : null}

          <Card className="relative gap-0 overflow-hidden py-0">
            <div
              data-cy="workflow-canvas"
              className="workflow-canvas h-[calc(100svh-17rem)] min-h-[520px] w-full"
              onDragOver={(event) => {
                if (event.dataTransfer.types.includes("application/x-kora-node")) {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }
              }}
              onDrop={(event) => {
                const kind = event.dataTransfer.getData("application/x-kora-node") as NodeKind;
                if (!kind) return;
                event.preventDefault();
                const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
                addNode(kind, { x: position.x - 100, y: position.y - 40 });
              }}
            >
              <ReactFlow
                nodes={displayNodes}
                edges={displayEdges}
                nodeTypes={nodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onBeforeDelete={async () => {
                  pushHistory();
                  return true;
                }}
                onNodeDragStart={() => pushHistory()}
                onNodeClick={(_, node) => {
                  setShowSettings(true);
                  setSelected(node.id);
                  setSelectedEdgeId("");
                }}
                onEdgeClick={(_, edge) => {
                  setSelectedEdgeId(edge.id);
                  setSelected("");
                }}
                deleteKeyCode={["Backspace", "Delete"]}
                fitView
                fitViewOptions={{ padding: 0.25 }}
                minZoom={0.2}
                maxZoom={1.5}
                aria-label="Workflow canvas. Drag nodes to arrange and connect handles to edit the flow."
              >
                <Background color="#dfe4e1" gap={19} size={1} />
                <Controls />
                {nodes.length >= 6 ? (
                  <MiniMap
                    pannable
                    zoomable
                    nodeColor={(node) => (runPath.includes(node.id) ? "#e68a62" : "#bdc9c2")}
                  />
                ) : null}
              </ReactFlow>
            {loaded && nodes.length === 0 ? (
              <div className="bg-background/80 absolute inset-0 z-10 grid place-items-center p-6 backdrop-blur-[1px]">
                <div className="max-w-md space-y-4 text-center">
                  <span className="bg-brand/10 text-brand mx-auto grid size-11 place-items-center rounded-xl">
                    <Sparkles size={20} />
                  </span>
                  <h2 className="text-lg font-semibold">Start with a template</h2>
                  <p className="text-muted-foreground text-sm">
                    A workflow runs when a call or message arrives: <b>Trigger → steps → End</b>. Pick a starting point, or add a Trigger from the left.
                  </p>
                  <div className="grid gap-2 text-left">
                    <button type="button" onClick={() => applyTemplate("agent")} className="hover:bg-muted/60 rounded-xl border p-3 transition-colors">
                      <span className="block text-sm font-semibold">Answer with an AI agent</span>
                      <span className="text-muted-foreground block text-xs">Inbound call → AI agent → resolved, or escalate if it gets stuck.</span>
                    </button>
                    <button type="button" onClick={() => applyTemplate("verify")} className="hover:bg-muted/60 rounded-xl border p-3 transition-colors">
                      <span className="block text-sm font-semibold">Verify identity first</span>
                      <span className="text-muted-foreground block text-xs">Inbound call → check who’s calling → AI agent → resolved or escalated.</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
            </div>
            {runPath.length > 0 ? (
              <Badge className="bg-brand text-primary absolute top-3 right-3 gap-1.5 rounded-md text-[10px]">
                <Play size={11} /> Sandbox running · step {runPath.length}
              </Badge>
            ) : null}
          </Card>

          {showSettings ? (
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="flex-row items-center justify-between gap-2 border-b px-4 py-3">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">
                SETTINGS
              </CardTitle>
              {selectedEdge ? (
                <Badge variant="outline" className="text-[10px]">
                  Edge
                </Badge>
              ) : selectedNode ? (
                <Badge
                  variant="outline"
                  className="text-[10px]"
                  style={{ color: nodeKindMeta(selectedNode.data.kind).color }}
                >
                  {nodeKindMeta(selectedNode.data.kind).label}
                </Badge>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-3 p-4">
              {selectedEdge ? (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="edge-label">Edge label</Label>
                    {(() => {
                      const label = String(selectedEdge.label ?? "");
                      const known = edgeLabelChoices.some((option) => option.value === label);
                      const custom =
                        customFieldKeys[`edge:${selectedEdge.id}`] || (Boolean(label) && !known);
                      const selectValue = custom
                        ? CUSTOM_VALUE
                        : known
                          ? label || EMPTY_VALUE
                          : undefined;
                      return (
                        <>
                          <Select
                            value={selectValue}
                            onValueChange={(next) => {
                              if (next === CUSTOM_VALUE) {
                                setCustomFieldKeys((current) => ({
                                  ...current,
                                  [`edge:${selectedEdge.id}`]: true,
                                }));
                                return;
                              }
                              setCustomFieldKeys((current) => {
                                const copy = { ...current };
                                delete copy[`edge:${selectedEdge.id}`];
                                return copy;
                              });
                              updateEdgeLabel(next === EMPTY_VALUE ? "" : next);
                            }}
                          >
                            <SelectTrigger id="edge-label" className="w-full">
                              <SelectValue placeholder="Select a path label…" />
                            </SelectTrigger>
                            <SelectContent>
                              {edgeLabelChoices.map((option) => (
                                <SelectItem
                                  key={option.value || EMPTY_VALUE}
                                  value={option.value || EMPTY_VALUE}
                                >
                                  {option.label || "(default)"}
                                </SelectItem>
                              ))}
                              <SelectItem value={CUSTOM_VALUE}>Custom…</SelectItem>
                            </SelectContent>
                          </Select>
                          {custom ? (
                            <Input
                              value={label}
                              placeholder="custom label"
                              onChange={(event) => updateEdgeLabel(event.target.value)}
                            />
                          ) : null}
                        </>
                      );
                    })()}
                  </div>
                  <p className="text-muted-foreground text-[11px]">
                    Labels decide which path the run takes after this step.
                  </p>
                </>
              ) : selectedNode ? (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="selected-node">Node label</Label>
                    <Input
                      id="selected-node"
                      value={selectedNode.data.label}
                      onChange={(event) => updateNode({ label: event.target.value })}
                    />
                  </div>
                  {configFields.map((field) => renderConfigField(field))}
                  {!LIVE_KINDS.has(selectedNode.data.kind) ? (
                    <div className="text-muted-foreground flex items-start gap-2 rounded-lg border px-2.5 py-2 text-[11px]">
                      <CircleAlert size={13} className="mt-0.5 shrink-0" />
                      This step is not fully wired at runtime yet.
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-[11px]">
                      These fields are used when the workflow runs.
                    </p>
                  )}
                  {selectedNode.data.kind !== "trigger" ? (
                    <Button data-cy="duplicate-step" variant="outline" size="sm" className="w-full" onClick={duplicateSelected}>
                      <Copy size={13} /> Duplicate step
                    </Button>
                  ) : null}
                  <Button
                    data-cy="delete-step"
                    variant="ghost"
                    size="sm"
                    className="text-destructive w-full"
                    onClick={removeSelectedStep}
                  >
                    Delete this step
                  </Button>
                </>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Select a step to edit it, or click a line to name that path. Press Delete to remove the selected step.
                </p>
              )}
            </CardContent>
          </Card>
          ) : null}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">
                CHECKS
              </CardTitle>
              <Button variant="ghost" size="xs" onClick={validateGraph}>
                <RotateCcw size={12} /> Re-run
              </Button>
            </CardHeader>
            <CardContent>
              {!validationRun ? (
                <p className="text-muted-foreground text-sm">
                  Press Validate to check that every step is connected and configured.
                </p>
              ) : (
                <ul className="space-y-2">
                  {shownIssues.map((issue, index) => (
                    <li
                      key={index}
                      className={cn(
                        "flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs",
                        issue.severity === "error" &&
                          "border-red-300/60 bg-red-500/10 text-red-900 dark:text-red-200",
                        issue.severity === "warning" &&
                          "border-amber-300/60 bg-amber-500/10 text-amber-900 dark:text-amber-200",
                        issue.severity === "info" && "bg-muted/40 text-muted-foreground",
                      )}
                    >
                      {issue.severity === "error" ? (
                        <CircleX size={13} className="mt-0.5 shrink-0" />
                      ) : issue.severity === "warning" ? (
                        <CircleAlert size={13} className="mt-0.5 shrink-0" />
                      ) : (
                        <Check size={13} className="mt-0.5 shrink-0" />
                      )}
                      {issue.message}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">
                WALK-THROUGH
              </CardTitle>
              <div className="flex flex-wrap gap-1">
                <Button variant="outline" size="xs" onClick={startRun}>
                  <Play size={12} /> Preview
                </Button>
                <Button variant="outline" size="xs" onClick={stepOnce}>
                  <StepForward size={12} /> Step
                </Button>
                <Button variant="outline" size="xs" onClick={resetRun}>
                  <RotateCcw size={12} /> Reset
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {runLog.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  Step through the flow on your screen to see the path it would take. This doesn’t place a real call.
                  See Execution history for live runs.
                </p>
              ) : (
                <ol className="space-y-2">
                  {runLog.map((line, index) => (
                    <li key={index} className="flex gap-2 text-sm">
                      <span className="bg-muted text-muted-foreground grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-semibold">
                        {index + 1}
                      </span>
                      {line}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="bg-brand size-1.5 rounded-full" />
            Draft changes are saved to this workflow
          </span>
          <Link
            href={`/app/designer/workflows/${definitionId}/runs`}
            className="text-foreground hover:text-brand inline-flex items-center gap-1 font-medium"
          >
            Execution history <ArrowLeft size={13} className="rotate-180" />
          </Link>
        </div>
      </div>

      <PublishDialog
        open={confirmPublish}
        name={definition?.name ?? "this workflow"}
        nextVersion={(definition?.published_version ?? 0) + 1}
        scope={definition?.channel_scope ?? "any"}
        warnings={shownIssues.filter((issue) => issue.severity === "warning")}
        onConfirm={() => void publishGraph()}
        onClose={() => setConfirmPublish(false)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </>
  );
}

export function WorkflowBuilder({
  definitionId,
  runId,
}: {
  definitionId: string;
  runId?: string;
}) {
  return (
    <ReactFlowProvider>
      <BuilderCanvas definitionId={definitionId} runId={runId} />
    </ReactFlowProvider>
  );
}
