import type { Edge, Node } from "@xyflow/react";

export type NodeKind =
  | "trigger"
  | "agent"
  | "question"
  | "verify"
  | "condition"
  | "action"
  | "human"
  | "timer"
  | "approval"
  | "jev"
  | "subgraph"
  | "end";

export interface NodeKindMeta {
  kind: NodeKind;
  label: string;
  group: "Conversation" | "Logic" | "Actions" | "Flow";
  description: string;
  color: string;
  glyph: string;
}

export const nodeKinds: NodeKindMeta[] = [
  { kind: "trigger", label: "Trigger", group: "Flow", description: "Start on an inbound call, message, campaign dial, or completed interaction", color: "#e88c61", glyph: "▶" },
  { kind: "agent", label: "Agent session", group: "Conversation", description: "Run a published agent until exit guards", color: "#586d8a", glyph: "A" },
  { kind: "question", label: "Ask a question", group: "Conversation", description: "Single-prompt wait (prefer Agent)", color: "#586d8a", glyph: "?" },
  { kind: "verify", label: "Verify identity", group: "Conversation", description: "Prefer agent ID&V tools unless wired", color: "#4d8a68", glyph: "✓" },
  { kind: "condition", label: "Branch condition", group: "Logic", description: "Split on true/false edge labels", color: "#8d754c", glyph: "⋔" },
  { kind: "timer", label: "Wait", group: "Logic", description: "Pause on a durable timer", color: "#8d754c", glyph: "◷" },
  { kind: "jev", label: "Decide next step", group: "Logic", description: "Route to continue, hand off, or fallback", color: "#8d754c", glyph: "◇" },
  { kind: "action", label: "Run approved action", group: "Actions", description: "Use a safe operation", color: "#6c6089", glyph: "⚙" },
  { kind: "approval", label: "Wait for approval", group: "Actions", description: "Pause until a person decides", color: "#6c6089", glyph: "⚑" },
  { kind: "human", label: "Escalate to queue", group: "Actions", description: "Real queue handoff with context", color: "#4a5fa0", glyph: "☺" },
  { kind: "subgraph", label: "Subgraph", group: "Actions", description: "No subgraph runtime is configured", color: "#6c6089", glyph: "⧉" },
  { kind: "end", label: "End", group: "Flow", description: "Complete the workflow", color: "#55a178", glyph: "■" },
];

export type ConfigOption = { value: string; label: string };

export type ConfigFieldControl = "text" | "select" | "multi" | "resource";

export interface ConfigFieldDef {
  key: string;
  label: string;
  placeholder?: string;
  control?: ConfigFieldControl;
  options?: ConfigOption[];
  /** Load choices from tenant data (published agents or queues). */
  resource?: "agent_version" | "queue";
  /** Allow typing a value that is not in the fixed options list. */
  allowCustom?: boolean;
}

export const TRIGGER_EVENT_OPTIONS: ConfigOption[] = [
  { value: "inbound.voice", label: "Inbound voice call" },
  { value: "inbound.message", label: "Inbound message" },
  { value: "campaign.dial", label: "Campaign dial" },
  { value: "interaction.completed", label: "Interaction completed" },
];

export const AGENT_CHANNEL_OPTIONS: ConfigOption[] = [
  { value: "voice", label: "Voice" },
  { value: "digital", label: "Messaging" },
];

export const AGENT_EXIT_OPTIONS: ConfigOption[] = [
  { value: "end_interaction", label: "Conversation ended" },
  { value: "handoff", label: "Handed off to human" },
  { value: "fallback", label: "Fallback" },
  { value: "max_turns", label: "Max turns reached" },
  { value: "idle_timeout", label: "Idle timeout" },
];

export const VERIFY_METHOD_OPTIONS: ConfigOption[] = [
  { value: "otp", label: "One-time passcode" },
  { value: "account_last4", label: "Account last 4 digits" },
  { value: "dob", label: "Date of birth" },
  { value: "custom", label: "Custom / agent tools" },
];

export const END_OUTCOME_OPTIONS: ConfigOption[] = [
  { value: "resolved", label: "Resolved" },
  { value: "escalated", label: "Escalated" },
  { value: "abandoned", label: "Abandoned" },
  { value: "failed", label: "Failed" },
];

export const EDGE_LABEL_OPTIONS: ConfigOption[] = [
  { value: "true", label: "true" },
  { value: "false", label: "false" },
  { value: "fallback", label: "fallback" },
  { value: "continue", label: "continue" },
  { value: "handoff", label: "handoff" },
  { value: "end_interaction", label: "end_interaction" },
  { value: "max_turns", label: "max_turns" },
  { value: "idle_timeout", label: "idle_timeout" },
  { value: "rejected", label: "rejected" },
  { value: "error", label: "error" },
];

export function edgeLabelOptionsFor(kind?: NodeKind | null): ConfigOption[] {
  if (kind === "condition") {
    return [
      { value: "true", label: "true" },
      { value: "false", label: "false" },
    ];
  }
  if (kind === "agent") {
    return AGENT_EXIT_OPTIONS.map((option) => ({
      value: option.value,
      label: option.value,
    }));
  }
  if (kind === "jev") {
    return [
      { value: "continue", label: "continue" },
      { value: "handoff", label: "handoff" },
      { value: "fallback", label: "fallback" },
    ];
  }
  if (kind === "approval") {
    return [
      { value: "rejected", label: "rejected" },
      { value: "", label: "(approved / default)" },
    ];
  }
  if (kind === "action") {
    return [
      { value: "error", label: "error" },
      { value: "fallback", label: "fallback" },
    ];
  }
  return EDGE_LABEL_OPTIONS;
}

export const kindConfigFields: Record<NodeKind, ConfigFieldDef[]> = {
  trigger: [
    {
      key: "event",
      label: "Starting event",
      control: "select",
      options: TRIGGER_EVENT_OPTIONS,
    },
    { key: "filter", label: "Filter expression (optional)", placeholder: "state.amount <= 10000" },
  ],
  agent: [
    {
      key: "agent_version_id",
      label: "Published agent",
      control: "resource",
      resource: "agent_version",
    },
    {
      key: "channel",
      label: "Channel",
      control: "select",
      options: AGENT_CHANNEL_OPTIONS,
    },
    {
      key: "exit_on",
      label: "Exit when",
      control: "multi",
      options: AGENT_EXIT_OPTIONS,
    },
    { key: "max_turns", label: "Max turns (optional)", placeholder: "20" },
    { key: "idle_seconds", label: "Idle seconds (optional)", placeholder: "120" },
    { key: "outcome_key", label: "Outcome state key (optional)", placeholder: "disposition" },
  ],
  question: [{ key: "prompt", label: "Question prompt" }],
  verify: [
    {
      key: "method",
      label: "Verification method",
      control: "select",
      options: VERIFY_METHOD_OPTIONS,
      allowCustom: true,
    },
  ],
  condition: [
    { key: "expression", label: "Condition expression", placeholder: "state.amount <= 10000" },
  ],
  action: [
    { key: "operation", label: "Operation" },
    { key: "policy", label: "Policy" },
  ],
  human: [
    {
      key: "queue",
      label: "Queue",
      control: "resource",
      resource: "queue",
    },
  ],
  timer: [{ key: "seconds", label: "Seconds", placeholder: "30" }],
  approval: [
    { key: "action", label: "Action code" },
    { key: "amount", label: "Amount" },
  ],
  jev: [{ key: "prompt", label: "What should this decision consider?" }],
  subgraph: [{ key: "name", label: "Name" }],
  end: [
    {
      key: "outcome",
      label: "End outcome",
      control: "select",
      options: END_OUTCOME_OPTIONS,
      allowCustom: true,
    },
  ],
};

export function nodeKindMeta(kind: NodeKind): NodeKindMeta {
  return nodeKinds.find((meta) => meta.kind === kind) ?? nodeKinds[0];
}

export interface WorkflowNodeData extends Record<string, unknown> {
  kind: NodeKind;
  label: string;
  config: Record<string, string>;
}

export type WorkflowNode = Node<WorkflowNodeData, "cx">;

export interface WorkflowDocument {
  schema_version: number;
  nodes: WorkflowNode[];
  edges: { id: string; source: string; target: string; label?: string }[];
}

export interface WorkflowDefinitionRecord {
  id: string;
  name: string;
  status: string;
  channel_scope: string;
  draft: WorkflowDocument;
  published_version: number | null;
  /** DAG-31: never published, or explicitly reopened with "Create draft from vN". */
  has_open_draft?: boolean;
  draft_from_version?: number | null;
  trigger: string;
  updated_at: string;
}

export interface WorkflowVersionRecord {
  id: string;
  version: number;
  published_at: string;
  published_by: string | null;
  document?: WorkflowDocument;
}

export type RunStepState = "active" | "succeeded" | "failed" | "waiting";

export interface WorkflowRunPath {
  id: string;
  definition_id: string;
  status: string;
  phase: string;
  node_id: string | null;
  version: number;
  document: WorkflowDocument;
  steps: {
    node_id: string;
    status: string;
    state: RunStepState;
    started_at: string | null;
    finished_at: string | null;
    error: string;
    exit_reason: string;
  }[];
  interaction_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowRunRecord {
  id: string;
  definition_id: string;
  status: string;
  version: number;
  version_id: string;
  node_id: string | null;
  phase: string;
  snapshot: { node_id: string | null; phase: string };
  created_at: string;
  updated_at?: string;
  outcome?: string;
  nodes?: { node_id: string; status: string; output: Record<string, unknown>; error: string }[];
}

export interface ValidationIssue {
  severity: "error" | "warning" | "info";
  message: string;
  /** The step this problem belongs to, so the canvas can mark it. */
  nodeId?: string;
  /** The line this problem belongs to (unlabelled branch). */
  edgeId?: string;
}

/** Every path leaving these steps must say which outcome it is for (DAG-22/51). */
export const BRANCHING_KINDS = new Set<NodeKind>(["condition", "agent", "jev"]);

/**
 * Which canvas steps does an issue belong to? Local checks carry a nodeId; server messages
 * quote the step label (e.g. `Agent node "Agent session" needs…`), so match on that.
 */
export function issueNodeIds(issue: ValidationIssue, nodes: WorkflowNode[]): string[] {
  if (issue.nodeId) return [issue.nodeId];
  return nodes.filter((node) => node.data.label && issue.message.includes(`"${node.data.label}"`)).map((node) => node.id);
}

export function validateWorkflow(nodes: WorkflowNode[], edges: Edge[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const ids = nodes.map((node) => node.id);
  const idSet = new Set(ids);
  const adjacency = new Map<string, string[]>();
  ids.forEach((id) => adjacency.set(id, []));
  edges.forEach((edge) => {
    if (idSet.has(edge.source) && idSet.has(edge.target)) adjacency.get(edge.source)?.push(edge.target);
  });

  const trigger = nodes.find((node) => node.data.kind === "trigger");
  const ends = nodes.filter((node) => node.data.kind === "end");

  if (!trigger) issues.push({ severity: "error", message: "Add a Trigger. It’s the step that starts the workflow." });
  if (ends.length === 0) issues.push({ severity: "error", message: "Add an End step so the workflow knows when it’s finished." });

  const cycles = findCycles(adjacency);
  cycles.forEach((cycle) => issues.push({ severity: "error", message: `Cycle detected: ${cycle.join(" → ")} → ${cycle[0]}.` }));

  if (trigger) {
    const reachable = reachFrom(trigger.id, adjacency);
    const orphans = ids.filter((id) => id !== trigger.id && !reachable.has(id));
    orphans.forEach((id) => {
      const node = nodes.find((item) => item.id === id);
      issues.push({ severity: "warning", nodeId: id, message: `"${node?.data.label ?? id}" can’t be reached from the trigger, so it will never run. Connect it, or delete it.` });
    });
    const reachableEnd = ends.some((end) => reachable.has(end.id));
    if (ends.length > 0 && !reachableEnd) issues.push({ severity: "error", message: "No end node is reachable from the trigger." });
    nodes.filter((node) => node.data.kind !== "end" && reachable.has(node.id)).forEach((node) => {
      if ((adjacency.get(node.id) ?? []).length === 0) issues.push({ severity: "warning", nodeId: node.id, message: `"${node.data.label}" isn’t connected to a next step. Drag from its right-hand dot to another step.` });
    });
  }

  if (edges.some((edge) => !idSet.has(edge.source) || !idSet.has(edge.target))) issues.push({ severity: "warning", message: "Some connections reference missing nodes." });

  const labeled = new Map<string, Set<string>>();
  ids.forEach((id) => labeled.set(id, new Set()));
  edges.forEach((edge) => {
    if (!idSet.has(edge.source)) return;
    const label = String(edge.label || "").trim();
    if (label) labeled.get(edge.source)?.add(label);
  });
  nodes
    .filter((node) => node.data.kind === "agent")
    .forEach((node) => {
      const outs = labeled.get(node.id) ?? new Set();
      if (!outs.has("fallback")) {
        issues.push({
          severity: "error",
          nodeId: node.id,
          message: `"${node.data.label}" needs a "fallback" path for when the agent can’t continue. Click a line leaving it and name it "fallback".`,
        });
      }
      if (!(node.data.config.agent_version_id || "").trim()) {
        issues.push({
          severity: "error",
          nodeId: node.id,
          message: `"${node.data.label}" needs a published agent. Pick one in the panel on the right.`,
        });
      }
    });

  const kindById = new Map(nodes.map((node) => [node.id, node]));
  const flagged = new Set<string>();
  edges.forEach((edge) => {
    const source = kindById.get(edge.source);
    if (!source || !BRANCHING_KINDS.has(source.data.kind)) return;
    if (String(edge.label ?? "").trim()) return;
    issues.push({
      severity: "error",
      nodeId: flagged.has(source.id) ? undefined : source.id,
      edgeId: edge.id,
      message: `"${source.data.label}" has a path with no label. Click the line’s label and pick when to take it.`,
    });
    flagged.add(source.id);
  });

  if (issues.length === 0) issues.push({ severity: "info", message: "No structural problems found in this draft." });
  return issues;
}

function reachFrom(start: string, adjacency: Map<string, string[]>): Set<string> {
  const seen = new Set<string>([start]);
  const stack = [start];
  while (stack.length) {
    const current = stack.pop()!;
    (adjacency.get(current) ?? []).forEach((next) => {
      if (!seen.has(next)) { seen.add(next); stack.push(next); }
    });
  }
  return seen;
}

export function findCycles(adjacency: Map<string, string[]>): string[][] {
  let index = 0;
  const indices = new Map<string, number>();
  const low = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const cycles: string[][] = [];

  function strongConnect(node: string) {
    indices.set(node, index);
    low.set(node, index);
    index += 1;
    stack.push(node);
    onStack.add(node);

    for (const next of adjacency.get(node) ?? []) {
      if (!indices.has(next)) {
        strongConnect(next);
        low.set(node, Math.min(low.get(node)!, low.get(next)!));
      } else if (onStack.has(next)) {
        low.set(node, Math.min(low.get(node)!, indices.get(next)!));
      }
    }

    if (low.get(node) === indices.get(node)) {
      const component: string[] = [];
      let member: string;
      do {
        member = stack.pop()!;
        onStack.delete(member);
        component.push(member);
      } while (member !== node);

      const selfLoop = component.length === 1 && (adjacency.get(component[0]) ?? []).includes(component[0]);
      if (component.length > 1 || selfLoop) cycles.push(component);
    }
  }

  for (const node of adjacency.keys()) if (!indices.has(node)) strongConnect(node);
  return cycles;
}

export const triggerNodeIds = (nodes: WorkflowNode[]) => nodes.filter((node) => node.data.kind === "trigger").map((node) => node.id);
