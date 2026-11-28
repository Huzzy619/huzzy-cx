"use client";

import "@xyflow/react/dist/style.css";
import {
  addEdge,
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  SelectionMode,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
} from "@xyflow/react";
import { ArrowLeft, Eye, Play, RotateCcw, Sparkles, StepForward } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { WorkflowNodeCard } from "@/components/workflow-node";
import { edgeTypes, type LabelledEdge } from "@/components/workflow/canvas";
import { DiffPanel, PublishDialog } from "@/components/workflow/dialogs";
import { Inspector } from "@/components/workflow/inspector";
import { ChecksTray, ErrorBanner } from "@/components/workflow/issues";
import { StepPalette } from "@/components/workflow/palette";
import { buildTemplate, COL, documentOf, ROW, WORKFLOW_TEMPLATES, type TemplateKey } from "@/components/workflow/templates";
import { WorkflowToolbar, type SaveState, type ViewMode } from "@/components/workflow/toolbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";
import { onReconnect, subscribe } from "@/lib/realtime";
import { diffDocuments, type WorkflowDiff } from "@/lib/workflow-diff";
import {
  issueNodeIds,
  kindConfigFields,
  nodeKindMeta,
  validateWorkflow,
  type ConfigOption,
  type NodeKind,
  type ValidationIssue,
  type WorkflowDefinitionRecord,
  type WorkflowDocument,
  type WorkflowNode,
  type WorkflowNodeData,
  type WorkflowRunPath,
  type WorkflowVersionRecord,
} from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

const nodeTypes = { cx: WorkflowNodeCard };
const AUTOSAVE_MS = 1500;

let nodeCounter = 100;
const nextId = () => `node-${Date.now().toString(36)}-${nodeCounter++}`;

type Snap = { nodes: WorkflowNode[]; edges: Edge[] };
type RunState = "active" | "done" | "failed" | "waiting";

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

function hydrate(document: WorkflowDocument | undefined): { nodes: WorkflowNode[]; edges: Edge[] } {
  const nodes = (document?.nodes ?? []).map((node) => ({
    ...node,
    type: "cx" as const,
    data: { kind: node.data.kind, label: node.data.label, config: node.data.config ?? {} },
  }));
  return { nodes, edges: (document?.edges ?? []) as Edge[] };
}

function runStateOf(state: WorkflowRunPath["steps"][number]["state"]): RunState {
  return state === "succeeded" ? "done" : state;
}

function BuilderCanvas({ definitionId, runId }: { definitionId: string; runId?: string }) {
  // The editable draft.
  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  // A read-only document: the live version, or the version a run used.
  const [viewNodes, setViewNodes, onViewNodesChange] = useNodesState<WorkflowNode>([]);
  const [viewEdges, setViewEdges, onViewEdgesChange] = useEdgesState<Edge>([]);
  const [mode, setMode] = useState<ViewMode>(runId ? "run" : "draft");
  const [definition, setDefinition] = useState<WorkflowDefinitionRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [agentOptions, setAgentOptions] = useState<ConfigOption[]>([]);
  const [queueOptions, setQueueOptions] = useState<ConfigOption[]>([]);
  const [toast, setToast] = useState("");
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [validationRun, setValidationRun] = useState(false);
  const [serverIssues, setServerIssues] = useState<ValidationIssue[] | null>(null);
  const [runPath, setRunPath] = useState<string[]>([]);
  const [runLog, setRunLog] = useState<string[]>([]);
  const [run, setRun] = useState<WorkflowRunPath | null>(null);
  const [liveDoc, setLiveDoc] = useState<WorkflowDocument | null>(null);
  const [diffMode, setDiffMode] = useState(false);
  const [showLibrary, setShowLibrary] = useState(true);
  const [showSettings, setShowSettings] = useState(true);
  const [showMinimap, setShowMinimap] = useState(false);
  const [savedSig, setSavedSig] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("loading");
  const [, setHistoryTick] = useState(0);
  const { fitView, setCenter, screenToFlowPosition, zoomIn, zoomOut } = useReactFlow();
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const edgesRef = useRef(edges);
  edgesRef.current = edges;
  const past = useRef<Snap[]>([]);
  const future = useRef<Snap[]>([]);
  const lastEdit = useRef(0);
  const clip = useRef<{ nodes: WorkflowNode[]; edges: Edge[] } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const saving = useRef<Promise<unknown> | null>(null);

  const hasDraft = definition ? definition.has_open_draft !== false || !definition.published_version : true;
  const editable = loaded && mode === "draft" && hasDraft;

  const pushHistory = useCallback(() => {
    past.current.push({ nodes: nodesRef.current, edges: edgesRef.current });
    if (past.current.length > 60) past.current.shift();
    future.current = [];
    setHistoryTick((tick) => tick + 1);
  }, []);
  const refit = useCallback(() => {
    window.setTimeout(() => void fitView({ padding: 0.12, maxZoom: 1, duration: 300 }), 80);
  }, [fitView]);

  /* ---------------- loading ---------------- */

  useEffect(() => {
    let cancelled = false;
    async function loadResources() {
      // Agents first and on their own: templates and the agent step need them, queues can follow.
      try {
        const agents = await tenantPage<{ id: string; name: string; active_version_id?: string | null }>("/voice-agents");
        if (!cancelled) setAgentOptions(agents.filter((agent) => agent.active_version_id).map((agent) => ({ value: String(agent.active_version_id), label: agent.name })));
      } catch {
        if (!cancelled) setAgentOptions([]);
      }
      try {
        const centres = await tenantPage<{ id: string; name: string }>("/contact-centres");
        const nested = await Promise.all(
          centres.map(async (centre) => {
            const queues = await tenantPage<{ id: string; name: string }>(`/contact-centres/${centre.id}/queues`);
            return queues.map((queue) => ({ value: queue.id, label: centres.length > 1 ? `${centre.name} · ${queue.name}` : queue.name }));
          }),
        );
        if (!cancelled) setQueueOptions(nested.flat());
      } catch {
        if (!cancelled) setQueueOptions([]);
      }
    }
    void loadResources();
    return () => {
      cancelled = true;
    };
  }, []);

  const showDocument = useCallback(
    (document: WorkflowDocument | undefined) => {
      const { nodes: next, edges: nextEdges } = hydrate(document);
      setViewNodes(next);
      setViewEdges(nextEdges);
    },
    [setViewEdges, setViewNodes],
  );

  const loadRun = useCallback(async () => {
    if (!runId) return;
    const path = await tenantApi<WorkflowRunPath>(`/workflows/definitions/${definitionId}/runs/${runId}/path`);
    setRun(path);
    showDocument(path.document);
  }, [definitionId, runId, showDocument]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const row = await tenantApi<WorkflowDefinitionRecord>(`/workflows/definitions/${definitionId}`);
        if (cancelled) return;
        setDefinition(row);
        const draft = hydrate(row.draft);
        setNodes(draft.nodes);
        setEdges(draft.edges);
        setSavedSig(JSON.stringify(documentOf(draft.nodes, draft.edges)));
        setSaveState("saved");
        const draftOpen = row.has_open_draft !== false || !row.published_version;
        if (runId) await loadRun();
        else if (!draftOpen && row.published_version) {
          // DAG-30: a published workflow opens read-only on its live version.
          const version = await tenantApi<WorkflowVersionRecord>(`/workflows/definitions/${definitionId}/versions/${row.published_version}`);
          if (cancelled) return;
          setLiveDoc(version.document ?? null);
          showDocument(version.document);
          setMode("live");
        }
      } catch (caught) {
        if (!cancelled) setToast(caught instanceof ApiError ? caught.message : "Could not load this workflow.");
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [definitionId, runId, setEdges, setNodes, loadRun, showDocument]);

  // DAG-61: the run overlay follows the run as it progresses.
  useEffect(() => {
    if (!runId) return;
    const refresh = () => void loadRun().catch(() => undefined);
    const off = subscribe("workflow_run.updated", (payload) => {
      if (payload.run_id === runId) refresh();
    });
    const offReconnect = onReconnect(refresh);
    return () => {
      off();
      offReconnect();
    };
  }, [runId, loadRun]);

  /* ---------------- derived ---------------- */

  const issues = useMemo(() => validateWorkflow(nodes, edges), [nodes, edges]);
  const shownIssues = serverIssues ?? issues;
  const errors = shownIssues.filter((issue) => issue.severity === "error");
  const missingEdgeIds = useMemo(() => new Set(issues.map((issue) => issue.edgeId).filter(Boolean) as string[]), [issues]);
  const problemsByNode = useMemo(() => {
    const map = new Map<string, ValidationIssue[]>();
    for (const issue of shownIssues) {
      if (issue.severity === "info") continue;
      for (const id of issueNodeIds(issue, nodes)) map.set(id, [...(map.get(id) ?? []), issue]);
    }
    return map;
  }, [shownIssues, nodes]);

  const diff: WorkflowDiff | null = useMemo(
    () => (liveDoc && definition?.published_version ? diffDocuments(liveDoc, documentOf(nodes, edges) as WorkflowDocument) : null),
    [liveDoc, definition?.published_version, nodes, edges],
  );

  const runStates = useMemo(() => {
    const states: Record<string, RunState> = {};
    for (const step of run?.steps ?? []) states[step.node_id] = runStateOf(step.state);
    return states;
  }, [run]);

  const updateEdgeLabelById = useCallback(
    (edgeId: string, label: string) => {
      if (Date.now() - lastEdit.current > 1200) pushHistory();
      lastEdit.current = Date.now();
      setEdges((current) => current.map((edge) => (edge.id === edgeId ? { ...edge, label } : edge)));
    },
    [pushHistory, setEdges],
  );

  const activeNodes = mode === "draft" ? nodes : viewNodes;
  const activeEdges = mode === "draft" ? edges : viewEdges;

  const displayNodes = useMemo((): WorkflowNode[] => {
    if (mode !== "draft") {
      return viewNodes.map((node) => ({ ...node, draggable: false, connectable: false, data: { ...node.data, runState: runStates[node.id] } }));
    }
    const decorated: WorkflowNode[] = nodes.map((node) => {
      const pathIndex = runPath.indexOf(node.id);
      const walk: RunState | undefined = pathIndex === -1 ? undefined : pathIndex === runPath.length - 1 ? "active" : "done";
      return {
        ...node,
        draggable: editable,
        data: { ...node.data, problems: problemsByNode.get(node.id) ?? [], runState: walk, diff: diffMode ? (diff?.nodes.get(node.id) ?? null) : null },
      };
    });
    if (diffMode && diff) {
      for (const ghost of diff.removedNodes) {
        decorated.push({ ...ghost, id: `removed:${ghost.id}`, type: "cx", selectable: false, draggable: false, connectable: false, data: { ...ghost.data, problems: [], runState: undefined, diff: "removed" } } as WorkflowNode);
      }
    }
    return decorated;
  }, [mode, viewNodes, runStates, nodes, runPath, editable, problemsByNode, diffMode, diff]);

  const kindOf = useCallback((id: string, list: WorkflowNode[]) => list.find((node) => node.id === id)?.data.kind ?? null, []);

  const displayEdges: LabelledEdge[] = useMemo(() => {
    const list = activeEdges;
    const source = mode === "draft" ? nodes : viewNodes;
    const travelled = (edge: Edge) =>
      mode === "run" ? Boolean(runStates[edge.source] && runStates[edge.target]) : runPath.includes(edge.source) && runPath.includes(edge.target);
    return list.map((edge) => ({
      ...edge,
      type: "labelled" as const,
      animated: travelled(edge),
      data: {
        sourceKind: kindOf(edge.source, source),
        readOnly: !editable,
        missing: mode === "draft" && missingEdgeIds.has(edge.id),
        onLabel: updateEdgeLabelById,
      },
    }));
  }, [activeEdges, mode, nodes, viewNodes, runStates, runPath, kindOf, editable, missingEdgeIds, updateEdgeLabelById]);

  const signature = useMemo(() => JSON.stringify(documentOf(nodes, edges)), [nodes, edges]);
  const dirty = loaded && savedSig !== "" && signature !== savedSig;

  /* ---------------- autosave (DAG-04) ---------------- */

  const saveDraft = useCallback(async () => {
    const body = JSON.stringify(documentOf(nodesRef.current, edgesRef.current));
    setSaveState("saving");
    const request = tenantApi<WorkflowDefinitionRecord>(`/workflows/definitions/${definitionId}/draft`, { method: "PUT", body });
    saving.current = request;
    try {
      const saved = await request;
      setDefinition(saved);
      setSavedSig(body);
      setSaveState(JSON.stringify(documentOf(nodesRef.current, edgesRef.current)) === body ? "saved" : "dirty");
      return saved;
    } catch (caught) {
      setSaveState("error");
      throw caught;
    } finally {
      if (saving.current === request) saving.current = null;
    }
  }, [definitionId]);

  useEffect(() => {
    if (!editable) return;
    if (!dirty) {
      if (saveState === "dirty") setSaveState("saved");
      return;
    }
    if (saveState !== "saving" && saveState !== "error") setSaveState("dirty");
    const timer = window.setTimeout(() => {
      if (saving.current) return;
      void saveDraft().catch(() => undefined);
    }, AUTOSAVE_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, editable, dirty]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /* ---------------- selection ---------------- */

  const selectedNodes = activeNodes.filter((node) => node.selected);
  const selectedNode = selectedNodes.length === 1 ? selectedNodes[0] : null;
  const selectedEdge = selectedNodes.length === 0 ? (activeEdges.find((edge) => edge.selected) ?? null) : null;

  function selectOnly(id: string) {
    const setter = mode === "draft" ? setNodes : setViewNodes;
    setter((current) => current.map((node) => (node.selected === (node.id === id) ? node : { ...node, selected: node.id === id })));
    (mode === "draft" ? setEdges : setViewEdges)((current) => current.map((edge) => (edge.selected ? { ...edge, selected: false } : edge)));
  }

  function focusNode(id: string) {
    const node = activeNodes.find((item) => item.id === id);
    if (!node) return;
    selectOnly(id);
    setShowSettings(true);
    void setCenter(node.position.x + 100, node.position.y + 50, { zoom: 1, duration: 300 });
  }

  /* ---------------- editing ---------------- */

  function onConnect(connection: Connection) {
    if (!editable) return;
    pushHistory();
    const source = nodesRef.current.find((node) => node.id === connection.source);
    const label = defaultEdgeLabel(source, edgesRef.current);
    setEdges((current) => addEdge({ ...connection, label }, current));
  }

  function defaultsFor(kind: NodeKind) {
    const defaults: Record<string, string> = Object.fromEntries(kindConfigFields[kind].map((field) => [field.key, ""]));
    if (kind === "agent") {
      defaults.channel = "voice";
      defaults.exit_on = "end_interaction,handoff,fallback";
    }
    if (kind === "trigger") defaults.event = "inbound.voice";
    if (kind === "end") defaults.outcome = "resolved";
    if (kind === "verify") defaults.method = "otp";
    return defaults;
  }

  /**
   * Click: after the selected (or last) step, connected. Drop: where it landed, unconnected.
   * Keyboard (DAG-23): at the centre of the view, connected to the selected step when valid.
   */
  function addNode(kind: NodeKind, how: { at?: { x: number; y: number }; centre?: boolean } = {}) {
    if (!editable) return;
    pushHistory();
    const id = nextId();
    const meta = nodeKindMeta(kind);
    const current = nodesRef.current;
    const anchor = how.at ? undefined : how.centre ? selectedNode ?? undefined : (selectedNode ?? current[current.length - 1]);
    let position: { x: number; y: number };
    if (how.at) position = how.at;
    else if (how.centre) {
      const rect = canvasRef.current?.getBoundingClientRect();
      const centre = rect ? screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }) : { x: 160, y: 160 };
      position = { x: centre.x - 100, y: centre.y - 40 };
    } else {
      position = { x: anchor ? anchor.position.x + COL : 80, y: anchor ? anchor.position.y : 160 };
    }
    if (!how.at) while (current.some((node) => Math.abs(node.position.x - position.x) < COL - 40 && Math.abs(node.position.y - position.y) < ROW - 30)) position = { ...position, y: position.y + ROW };
    setNodes((list) => [...list.map((node) => (node.selected ? { ...node, selected: false } : node)), { id, type: "cx", position, selected: true, data: { kind, label: meta.label, config: defaultsFor(kind) } }]);
    const canLink = Boolean(anchor && anchor.data.kind !== "end" && kind !== "trigger");
    if (canLink && anchor) {
      setEdges((list) => addEdge({ id: `e-${anchor.id}-${id}`, source: anchor.id, target: id, label: defaultEdgeLabel(anchor, edgesRef.current) }, list));
    }
    setToast(canLink && anchor ? `${meta.label} added and connected after “${anchor.data.label}”.` : `${meta.label} added.`);
    if (!how.at && !how.centre) refit();
  }

  function tidyUp() {
    pushHistory();
    const positions = tidyPositions(nodes, edges);
    setNodes((current) => current.map((node) => ({ ...node, position: positions.get(node.id) ?? node.position })));
    refit();
  }

  async function applyTemplate(key: TemplateKey) {
    // The agent list may still be loading; fetch it now rather than leave the agent step empty.
    let options = agentOptions;
    if (!options.length) {
      try {
        const agents = await tenantPage<{ id: string; name: string; active_version_id?: string | null }>("/voice-agents");
        options = agents.filter((agent) => agent.active_version_id).map((agent) => ({ value: String(agent.active_version_id), label: agent.name }));
        setAgentOptions(options);
      } catch {
        options = [];
      }
    }
    pushHistory();
    const agentVersion = options[0]?.value ?? "";
    const template = buildTemplate(key, agentVersion);
    setNodes(template.nodes.map((node) => ({ ...node, selected: node.data.kind === "agent" && node.id === "t-agent" })));
    setEdges(template.edges);
    setToast(agentVersion ? "Starter flow added. Adjust any step, then Validate." : "Starter flow added. Publish a voice agent, then choose it on the agent step.");
    refit();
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

  /** DAG-21: copy the selection with the lines between its steps. */
  function copySelected() {
    const picked = nodesRef.current.filter((node) => node.selected && node.data.kind !== "trigger");
    if (!picked.length) return false;
    const ids = new Set(picked.map((node) => node.id));
    clip.current = { nodes: picked, edges: edgesRef.current.filter((edge) => ids.has(edge.source) && ids.has(edge.target)) };
    return true;
  }

  function pasteClipboard() {
    const copied = clip.current;
    if (!copied || !editable) return;
    pushHistory();
    const remap = new Map(copied.nodes.map((node) => [node.id, nextId()]));
    const single = copied.nodes.length === 1;
    setNodes((current) => [
      ...current.map((item) => (item.selected ? { ...item, selected: false } : item)),
      ...copied.nodes.map((node) => ({
        ...node,
        id: remap.get(node.id)!,
        selected: true,
        position: { x: node.position.x + 40, y: node.position.y + 70 },
        data: { ...node.data, label: single ? `${node.data.label} copy` : node.data.label, config: { ...node.data.config } },
      })),
    ]);
    setEdges((current) => [
      ...current,
      ...copied.edges.map((edge) => ({ ...edge, id: `e-${remap.get(edge.source)}-${remap.get(edge.target)}`, source: remap.get(edge.source)!, target: remap.get(edge.target)!, selected: false })),
    ]);
    setToast(single ? "Step duplicated." : `${copied.nodes.length} steps pasted.`);
  }

  function duplicateSelected() {
    if (copySelected()) pasteClipboard();
  }

  function removeSelected() {
    const ids = new Set(nodesRef.current.filter((node) => node.selected).map((node) => node.id));
    if (!ids.size) return;
    pushHistory();
    setNodes((current) => current.filter((node) => !ids.has(node.id)));
    setEdges((current) => current.filter((edge) => !ids.has(edge.source) && !ids.has(edge.target)));
  }

  function updateNode(patch: Partial<WorkflowNodeData>) {
    if (!selectedNode || !editable) return;
    if (Date.now() - lastEdit.current > 1200) pushHistory();
    lastEdit.current = Date.now();
    setNodes((current) =>
      current.map((node) => (node.id === selectedNode.id ? { ...node, data: { ...node.data, ...patch, config: { ...node.data.config, ...(patch.config ?? {}) } } } : node)),
    );
  }

  const handlers = useRef({ undo, redo, copySelected, pasteClipboard, duplicateSelected, editable, zoomIn, zoomOut, fitView });
  handlers.current = { undo, redo, copySelected, pasteClipboard, duplicateSelected, editable, zoomIn, zoomOut, fitView };
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (target?.closest("[role=dialog]")) return;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      const h = handlers.current;
      // DAG-24: zoom shortcuts work in every mode.
      if (mod && key === "0") {
        event.preventDefault();
        void h.fitView({ padding: 0.12, duration: 200 });
        return;
      }
      if (mod && (key === "=" || key === "+")) {
        event.preventDefault();
        void h.zoomIn({ duration: 150 });
        return;
      }
      if (mod && key === "-") {
        event.preventDefault();
        void h.zoomOut({ duration: 150 });
        return;
      }
      if (!h.editable) return;
      if (mod && key === "z") {
        event.preventDefault();
        if (event.shiftKey) h.redo();
        else h.undo();
      } else if (mod && key === "y") {
        event.preventDefault();
        h.redo();
      } else if (mod && key === "c") {
        h.copySelected();
      } else if (mod && key === "v") {
        event.preventDefault();
        h.pasteClipboard();
      } else if (mod && key === "d") {
        event.preventDefault();
        h.duplicateSelected();
      } else if (!mod && event.key === "/") {
        event.preventDefault();
        setShowLibrary(true);
        window.setTimeout(() => searchRef.current?.focus(), 0);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ---------------- server actions ---------------- */

  async function validateGraph() {
    setValidationRun(true);
    try {
      await saveDraft();
      const result = await tenantApi<{ ok: boolean; issues: ValidationIssue[] }>(`/workflows/definitions/${definitionId}/validate`, { method: "POST" });
      setServerIssues(result.issues);
      const blocking = result.issues.filter((issue) => issue.severity === "error");
      setToast(blocking.length === 0 ? "Server validation passed." : `${blocking.length} blocking issue(s) must be resolved before publishing.`);
    } catch (caught) {
      setToast(caught instanceof ApiError ? caught.message : "Validation failed.");
    }
  }

  // Edits after a server check make its result stale; go back to the live local checks.
  useEffect(() => {
    setServerIssues(null);
  }, [signature]);

  async function loadLiveDoc(version: number) {
    const row = await tenantApi<WorkflowVersionRecord>(`/workflows/definitions/${definitionId}/versions/${version}`);
    setLiveDoc(row.document ?? null);
    return row.document ?? null;
  }

  async function openPublish() {
    setConfirmPublish(true);
    if (definition?.published_version && !liveDoc) {
      try {
        await loadLiveDoc(definition.published_version);
      } catch {
        setToast("Could not load the live version to compare.");
      }
    }
  }

  async function publishGraph() {
    setConfirmPublish(false);
    setDiffMode(false);
    try {
      await saveDraft();
      const result = await tenantApi<{ ok: boolean; issues: ValidationIssue[]; version?: number }>(`/workflows/definitions/${definitionId}/publish`, { method: "POST" });
      setValidationRun(true);
      setServerIssues(result.issues);
      if (!result.ok) {
        setToast("Publish was refused. See the validation panel.");
        return;
      }
      const row = await tenantApi<WorkflowDefinitionRecord>(`/workflows/definitions/${definitionId}`);
      setDefinition(row);
      if (row.published_version) {
        const document = await loadLiveDoc(row.published_version);
        showDocument(document ?? undefined);
        setMode("live");
      }
      setToast(`Published version ${result.version}.`);
    } catch (caught) {
      setToast(caught instanceof ApiError ? caught.message : "Publish failed.");
    }
  }

  async function createDraft() {
    const version = definition?.published_version;
    if (!version) return;
    try {
      const row = await tenantApi<WorkflowDefinitionRecord>(`/workflows/definitions/${definitionId}/drafts?from_version=${version}`, { method: "POST" });
      setDefinition(row);
      const draft = hydrate(row.draft);
      past.current = [];
      future.current = [];
      setNodes(draft.nodes);
      setEdges(draft.edges);
      setSavedSig(JSON.stringify(documentOf(draft.nodes, draft.edges)));
      setSaveState("saved");
      setMode("draft");
      setToast(`Draft created from v${version}. Changes stay off the live version until you publish.`);
    } catch (caught) {
      setToast(caught instanceof ApiError ? caught.message : "Could not create a draft.");
    }
  }

  async function switchMode(next: "draft" | "live") {
    if (next === "live" && definition?.published_version) {
      try {
        const document = liveDoc ?? (await loadLiveDoc(definition.published_version));
        showDocument(document ?? undefined);
      } catch {
        setToast("Could not load the live version.");
        return;
      }
    }
    setDiffMode(false);
    setMode(next);
  }

  /* ---------------- walk-through (DAG-60) ---------------- */

  function stepRun(history: string[], path: string[]) {
    const currentId = path[path.length - 1];
    const node = nodes.find((item) => item.id === currentId);
    if (!node) return { history, path };
    const meta = nodeKindMeta(node.data.kind);
    const next = edges.find((edge) => edge.source === currentId);
    const historyNext = [...history, `${meta.label}: ${node.data.label}${next?.label ? ` → ${String(next.label)}` : ""}`];
    if (!next) return { history: historyNext, path };
    return { history: historyNext, path: [...path, next.target] };
  }

  function startRun() {
    const trigger = nodes.find((node) => node.data.kind === "trigger");
    if (!trigger) return;
    const { history, path } = stepRun([], [trigger.id]);
    setRunLog(history);
    setRunPath(path);
    selectOnly(path[path.length - 1]);
  }

  function stepOnce() {
    if (runPath.length === 0) {
      startRun();
      return;
    }
    const { history, path } = stepRun(runLog, runPath);
    setRunLog(history);
    setRunPath(path);
    selectOnly(path[path.length - 1]);
  }

  /* ---------------- render ---------------- */

  const runStep = run && selectedNode ? (run.steps.find((step) => step.node_id === selectedNode.id) ?? null) : null;
  const liveVersion = definition?.published_version ?? null;

  return (
    <>
      <div className="space-y-4">
        <WorkflowToolbar
          definitionId={definitionId}
          definition={definition}
          loaded={loaded}
          mode={mode}
          hasDraft={hasDraft}
          saveState={saveState}
          canUndo={past.current.length > 0}
          canRedo={future.current.length > 0}
          showLibrary={showLibrary}
          showSettings={showSettings}
          showMinimap={showMinimap}
          errorCount={errors.length}
          nodeCount={nodes.length}
          onMode={(next) => void switchMode(next)}
          onCreateDraft={() => void createDraft()}
          onUndo={undo}
          onRedo={redo}
          onToggleLibrary={() => setShowLibrary((value) => !value)}
          onToggleSettings={() => setShowSettings((value) => !value)}
          onToggleMinimap={() => setShowMinimap((value) => !value)}
          onTidy={tidyUp}
          onSave={() => {
            void saveDraft()
              .then(() => setToast("Draft saved."))
              .catch((caught) => setToast(caught instanceof ApiError ? caught.message : "Could not save the draft."));
          }}
          onValidate={() => void validateGraph()}
          onPublish={() => void openPublish()}
        />

        {mode === "run" && run ? (
          <p data-cy="run-banner" className="rounded-lg border px-3 py-2 text-xs">
            Showing run {run.id.slice(0, 8)} on the graph of v{run.version}, the version it ran. Tints show each step’s real status.{" "}
            <Link className="text-brand-text font-medium hover:underline" href={`/app/designer/workflows/${definitionId}`}>
              Back to the editor
            </Link>
          </p>
        ) : liveVersion && mode === "live" ? (
          <p data-cy="published-note" className="text-muted-foreground flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-xs">
            <Eye size={13} /> Version {liveVersion} is live. You’re viewing it read-only.
            {hasDraft ? " Switch to the draft to keep editing." : ` Create a draft from v${liveVersion} to change it.`}
          </p>
        ) : liveVersion ? (
          <p data-cy="published-note" className="text-muted-foreground rounded-lg border px-3 py-2 text-xs">
            Version {liveVersion} is live. What you change here is saved to a draft and doesn’t affect live conversations until you publish again.
          </p>
        ) : null}

        {editable ? <ErrorBanner errors={errors} nodes={nodes} onFocus={focusNode} /> : null}
        {diffMode && diff && liveVersion ? (
          <DiffPanel
            diff={diff}
            liveVersion={liveVersion}
            onFocus={focusNode}
            onBackToPublish={() => {
              setDiffMode(false);
              setConfirmPublish(true);
            }}
            onClose={() => setDiffMode(false)}
          />
        ) : null}

        <div
          className={cn(
            "grid gap-4",
            showLibrary && editable && showSettings
              ? "lg:grid-cols-[220px_minmax(0,1fr)_260px]"
              : showLibrary && editable
                ? "lg:grid-cols-[220px_minmax(0,1fr)]"
                : showSettings
                  ? "lg:grid-cols-[minmax(0,1fr)_260px]"
                  : "lg:grid-cols-1",
          )}
        >
          {showLibrary && editable ? <StepPalette ref={searchRef} disabled={!editable} onAdd={(kind) => addNode(kind)} onKeyboardAdd={(kind) => addNode(kind, { centre: true })} /> : null}

          <Card className="relative gap-0 overflow-hidden py-0">
            <div
              ref={canvasRef}
              data-cy="workflow-canvas"
              data-mode={mode}
              className="workflow-canvas h-[calc(100svh-17rem)] min-h-[520px] w-full"
              onDragOver={(event) => {
                if (editable && event.dataTransfer.types.includes("application/x-kora-node")) {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }
              }}
              onDrop={(event) => {
                const kind = event.dataTransfer.getData("application/x-kora-node") as NodeKind;
                if (!kind) return;
                event.preventDefault();
                const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
                addNode(kind, { at: { x: position.x - 100, y: position.y - 40 } });
              }}
            >
              <ReactFlow
                nodes={displayNodes}
                edges={displayEdges}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                onNodesChange={(changes) => {
                  if (mode === "draft") {
                    // Ghost steps from the diff are display-only.
                    onNodesChange(changes.filter((change) => !("id" in change && String(change.id).startsWith("removed:"))));
                  } else onViewNodesChange(changes.filter((change) => change.type === "select" || change.type === "dimensions"));
                }}
                onEdgesChange={(changes) => {
                  if (mode === "draft") onEdgesChange(changes);
                  else onViewEdgesChange(changes.filter((change) => change.type === "select"));
                }}
                onConnect={onConnect}
                onBeforeDelete={async ({ nodes: doomed }) => {
                  if (!editable) return false;
                  if (doomed.some((node) => node.id.startsWith("removed:"))) return false;
                  pushHistory();
                  return true;
                }}
                onNodeDragStart={() => editable && pushHistory()}
                onNodeClick={() => setShowSettings(true)}
                nodesConnectable={editable}
                nodesDraggable={editable}
                edgesFocusable
                deleteKeyCode={editable ? ["Backspace", "Delete"] : null}
                // DAG-21: shift-click adds to the selection; shift-drag draws a marquee.
                multiSelectionKeyCode={["Shift", "Meta", "Control"]}
                selectionKeyCode="Shift"
                selectionMode={SelectionMode.Partial}
                fitView
                fitViewOptions={{ padding: 0.25 }}
                minZoom={0.2}
                maxZoom={1.5}
                aria-label="Workflow canvas. Drag steps to arrange, connect handles to add paths, Shift-drag to select several."
              >
                <Background color="#dfe4e1" gap={19} size={1} />
                <Controls />
                {showMinimap ? (
                  <MiniMap
                    data-cy="minimap"
                    pannable
                    zoomable
                    nodeColor={(node) => (runPath.includes(node.id) || runStates[node.id] ? "#e68a62" : "#bdc9c2")}
                  />
                ) : null}
              </ReactFlow>
              {editable && nodes.length === 0 ? (
                <div className="bg-background/80 absolute inset-0 z-10 grid place-items-center p-6 backdrop-blur-[1px]">
                  <div className="max-w-md space-y-4 text-center">
                    <span className="bg-brand/10 text-brand-text mx-auto grid size-11 place-items-center rounded-xl">
                      <Sparkles size={20} />
                    </span>
                    <h2 className="text-lg font-semibold">Start with a template</h2>
                    <p className="text-muted-foreground text-sm">
                      A workflow runs when a call or message arrives: <b>Trigger → steps → End</b>. Pick a starting point, or add a Trigger from the left.
                    </p>
                    <div className="grid gap-2 text-left">
                      {WORKFLOW_TEMPLATES.filter((template) => template.key !== "blank").map((template) => (
                        <button key={template.key} type="button" onClick={() => void applyTemplate(template.key)} className="hover:bg-muted/60 rounded-xl border p-3 transition-colors">
                          <span className="block text-sm font-semibold">{template.name}</span>
                          <span className="text-muted-foreground block text-xs">{template.description}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
            {runPath.length > 0 && mode === "draft" ? (
              <Badge className="bg-brand text-on-brand absolute top-3 right-3 gap-1.5 rounded-md text-2xs">
                <Play size={11} /> Sandbox running · step {runPath.length}
              </Badge>
            ) : null}
          </Card>

          {showSettings ? (
            <Inspector
              node={selectedNode}
              edge={selectedEdge}
              edgeSourceKind={selectedEdge ? kindOf(selectedEdge.source, activeNodes) : null}
              selectedCount={selectedNodes.length}
              readOnly={!editable}
              agentOptions={agentOptions}
              queueOptions={queueOptions}
              run={mode === "run" ? run : null}
              runStep={runStep}
              onUpdateNode={updateNode}
              onUpdateEdgeLabel={(label) => selectedEdge && updateEdgeLabelById(selectedEdge.id, label)}
              onDuplicate={duplicateSelected}
              onDelete={removeSelected}
            />
          ) : null}
        </div>

        {mode === "draft" ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <ChecksTray ran={validationRun} issues={shownIssues} nodes={nodes} onRerun={() => void validateGraph()} onFocus={focusNode} />
            <Card>
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">WALK-THROUGH</CardTitle>
                <div className="flex flex-wrap gap-1">
                  <Button variant="outline" size="xs" onClick={startRun}>
                    <Play size={12} /> Preview
                  </Button>
                  <Button variant="outline" size="xs" onClick={stepOnce}>
                    <StepForward size={12} /> Step
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      setRunLog([]);
                      setRunPath([]);
                    }}
                  >
                    <RotateCcw size={12} /> Reset
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {runLog.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    Step through the flow on your screen to see the path it would take. This doesn’t place a real call. See Execution history for live runs.
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {runLog.map((line, index) => (
                      <li key={index} className="flex gap-2 text-sm">
                        <span className="bg-muted text-muted-foreground grid size-5 shrink-0 place-items-center rounded-full text-2xs font-semibold">{index + 1}</span>
                        {line}
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}

        <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="bg-brand size-1.5 rounded-full" />
            {editable ? "Drafts save automatically while you edit" : "Read-only view"}
          </span>
          <Link href={`/app/designer/workflows/${definitionId}/runs`} className="text-foreground hover:text-brand-text inline-flex items-center gap-1 font-medium">
            Execution history <ArrowLeft size={13} className="rotate-180" />
          </Link>
        </div>
      </div>

      <PublishDialog
        open={confirmPublish}
        name={definition?.name ?? "this workflow"}
        nextVersion={(liveVersion ?? 0) + 1}
        liveVersion={liveVersion}
        scope={definition?.channel_scope ?? "any"}
        warnings={shownIssues.filter((issue) => issue.severity === "warning")}
        diff={diff}
        onReviewChanges={() => {
          setConfirmPublish(false);
          setDiffMode(true);
        }}
        onConfirm={() => void publishGraph()}
        onClose={() => setConfirmPublish(false)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </>
  );
}

export function WorkflowBuilder({ definitionId, runId }: { definitionId: string; runId?: string }) {
  return (
    <ReactFlowProvider>
      <BuilderCanvas definitionId={definitionId} runId={runId} />
    </ReactFlowProvider>
  );
}

