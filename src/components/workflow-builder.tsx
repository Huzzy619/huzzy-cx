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
  Save,
  ShieldCheck,
  StepForward,
  Workflow as WorkflowIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { WorkflowNodeCard } from "@/components/workflow-node";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, tenantApi } from "@/lib/api";
import {
  nodeKindMeta,
  validateWorkflow,
  type NodeKind,
  type ValidationIssue,
  type WorkflowDefinitionRecord,
  type WorkflowNode,
  type WorkflowNodeData,
  type WorkflowRunRecord,
} from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

const nodeTypes = { cx: WorkflowNodeCard };

const kindConfigFields: Record<NodeKind, { key: string; label: string; placeholder?: string }[]> = {
  trigger: [
    { key: "event", label: "Starting event" },
    { key: "filter", label: "Filter expression", placeholder: "state.amount <= 10000" },
  ],
  question: [{ key: "prompt", label: "Question prompt" }],
  verify: [{ key: "method", label: "Verification method" }],
  condition: [{ key: "expression", label: "Condition expression", placeholder: "state.amount <= 10000" }],
  action: [
    { key: "operation", label: "Operation" },
    { key: "policy", label: "Policy" },
  ],
  human: [{ key: "queue", label: "Handoff queue" }],
  timer: [{ key: "seconds", label: "Seconds" }],
  approval: [
    { key: "action", label: "Action code" },
    { key: "amount", label: "Amount" },
  ],
  jev: [{ key: "prompt", label: "Prompt" }],
  subgraph: [{ key: "name", label: "Name" }],
  end: [{ key: "outcome", label: "End outcome" }],
};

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

function BuilderCanvas({ definitionId, runId }: { definitionId: string; runId?: string }) {
  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selected, setSelected] = useState("");
  const [toast, setToast] = useState("");
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [validationRun, setValidationRun] = useState(false);
  const [serverIssues, setServerIssues] = useState<ValidationIssue[] | null>(null);
  const [runPath, setRunPath] = useState<string[]>([]);
  const [runLog, setRunLog] = useState<string[]>([]);
  const [definition, setDefinition] = useState<WorkflowDefinitionRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const onConnect = useCallback(
    (connection: Connection) => setEdges((current) => addEdge(connection, current)),
    [setEdges],
  );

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
        setSelected(draftNodes[0]?.id ?? "");
        if (runId) {
          const run = await tenantApi<WorkflowRunRecord>(`/workflows/runs/${runId}`);
          if (!cancelled && run.node_id) setRunPath([run.node_id]);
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
  const selectedNode = nodes.find((node) => node.id === selected) ?? null;

  function addNode(kind: NodeKind) {
    const id = `node-${nodeCounter++}`;
    const meta = nodeKindMeta(kind);
    const config = Object.fromEntries(kindConfigFields[kind].map((field) => [field.key, ""]));
    setNodes((current) => [
      ...current,
      {
        id,
        type: "cx",
        position: {
          x: 340 + (current.length % 4) * 90,
          y: 380 + (current.length % 3) * 80,
        },
        data: { kind, label: meta.label, config },
      },
    ]);
    setSelected(id);
    setToast(`${meta.label} added.`);
  }

  function updateNode(patch: Partial<WorkflowNodeData>) {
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
                <Button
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
                <Button variant="outline" size="sm" onClick={validateGraph}>
                  <Check size={13} /> Validate
                </Button>
                <Button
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
          </div>
        </div>

        {errors.length > 0 ? (
          <div className="flex items-start gap-2 rounded-xl border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-900 dark:text-red-200">
            <CircleX size={14} className="mt-0.5 shrink-0" />
            <span>
              <b>
                {errors.length} blocking issue{errors.length > 1 ? "s" : ""}
              </b>{" "}
              — resolve before publishing. See the validation panel below.
            </span>
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[220px_1fr_240px]">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b px-4 py-3">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">
                NODE LIBRARY
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-3">
              <p className="text-muted-foreground text-xs">
                Add only supported actions to your flow.
              </p>
              {(["Flow", "Conversation", "Logic", "Actions"] as const).map((group) => (
                <div key={group} className="space-y-1.5">
                  <p className="text-muted-foreground text-[10px] font-semibold tracking-wide uppercase">
                    {group}
                  </p>
                  {(
                    [
                      "trigger",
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
                    .map((kind) => {
                      const meta = nodeKindMeta(kind);
                      return (
                        <button
                          key={kind}
                          type="button"
                          className="hover:bg-muted/60 flex w-full items-center gap-2 rounded-lg border px-2 py-2 text-left transition-colors"
                          onClick={() => addNode(kind)}
                        >
                          <span
                            className="grid size-6 shrink-0 place-items-center rounded-md text-xs"
                            style={{ color: meta.color, background: `${meta.color}18` }}
                          >
                            {meta.glyph}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold">{meta.label}</span>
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

          <Card className="relative gap-0 overflow-hidden py-0">
            <div className="workflow-canvas h-[420px] w-full">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onNodeClick={(_, node) => setSelected(node.id)}
                fitView
                fitViewOptions={{ padding: 0.25 }}
                minZoom={0.2}
                maxZoom={1.5}
                aria-label="Workflow canvas. Drag nodes to arrange and connect handles to edit the flow."
              >
                <Background color="#dfe4e1" gap={19} size={1} />
                <Controls />
                <MiniMap
                  pannable
                  zoomable
                  nodeColor={(node) => (runPath.includes(node.id) ? "#e68a62" : "#bdc9c2")}
                />
              </ReactFlow>
            </div>
            <Badge
              variant="secondary"
              className="absolute top-3 left-3 gap-1.5 rounded-md text-[10px] tracking-wide"
            >
              <span className="bg-brand size-1.5 rounded-full" />
              INTERACTIVE PREVIEW CANVAS
            </Badge>
            {runPath.length > 0 ? (
              <Badge className="bg-brand text-primary absolute top-3 right-3 gap-1.5 rounded-md text-[10px]">
                <Play size={11} /> Sandbox running · step {runPath.length}
              </Badge>
            ) : null}
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="flex-row items-center justify-between gap-2 border-b px-4 py-3">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">
                CONFIGURATION
              </CardTitle>
              {selectedNode ? (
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
              {selectedNode ? (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="selected-node">Node label</Label>
                    <Input
                      id="selected-node"
                      value={selectedNode.data.label}
                      onChange={(event) => updateNode({ label: event.target.value })}
                    />
                  </div>
                  {configFields.map((field) => (
                    <div key={field.key} className="space-y-1.5">
                      <Label htmlFor={`cfg-${field.key}`}>{field.label}</Label>
                      <Input
                        id={`cfg-${field.key}`}
                        placeholder={field.placeholder}
                        value={selectedNode.data.config[field.key] ?? ""}
                        onChange={(event) =>
                          updateNode({ config: { [field.key]: event.target.value } })
                        }
                      />
                    </div>
                  ))}
                  <div className="text-muted-foreground flex items-start gap-2 rounded-lg border px-2.5 py-2 text-[11px]">
                    <CircleAlert size={13} className="mt-0.5 shrink-0" />
                    Configuration choices shown here are illustrative, not executable.
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => addNode("action")}
                  >
                    <Plus size={14} /> Add action node
                  </Button>
                </>
              ) : (
                <p className="text-muted-foreground text-sm">Select a node to configure it.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">
                VALIDATION
              </CardTitle>
              <Button variant="ghost" size="xs" onClick={validateGraph}>
                <RotateCcw size={12} /> Re-run
              </Button>
            </CardHeader>
            <CardContent>
              {!validationRun ? (
                <p className="text-muted-foreground text-sm">
                  Run validation with Tarjan cycle detection to check the graph for blocking issues.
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
                SANDBOX RUN
              </CardTitle>
              <div className="flex flex-wrap gap-1">
                <Button variant="outline" size="xs" onClick={startRun}>
                  <Play size={12} /> Run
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
                  Run the workflow in the sandbox to step through the path a customer would take. This
                  preview does not call tools.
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

      <ActionDialog
        open={confirmPublish}
        title={`Publish ${definition?.name ?? "this workflow"}?`}
        description={
          definition?.published_version
            ? `This publishes the next version after v${definition.published_version} for newly started runs.`
            : "This publishes the first version for newly started runs."
        }
        consequence="New runs follow this version. A run already started keeps the version it began with."
        confirmLabel="Confirm publish"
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
