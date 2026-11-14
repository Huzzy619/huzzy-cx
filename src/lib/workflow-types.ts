import type { Edge, Node } from "@xyflow/react";

export type NodeKind =
  | "trigger"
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
  { kind: "trigger", label: "Trigger", group: "Flow", description: "Starts the workflow", color: "#e88c61", glyph: "▶" },
  { kind: "question", label: "Ask a question", group: "Conversation", description: "Collect customer input", color: "#586d8a", glyph: "?" },
  { kind: "verify", label: "Verify identity", group: "Conversation", description: "Approved verification step", color: "#4d8a68", glyph: "✓" },
  { kind: "condition", label: "Branch condition", group: "Logic", description: "Split the path on a rule", color: "#8d754c", glyph: "⋔" },
  { kind: "timer", label: "Wait", group: "Logic", description: "Pause on a durable timer", color: "#8d754c", glyph: "◷" },
  { kind: "jev", label: "Jev branch", group: "Logic", description: "Continue, handoff, or fallback", color: "#8d754c", glyph: "J" },
  { kind: "action", label: "Run approved action", group: "Actions", description: "Use a safe operation", color: "#6c6089", glyph: "⚙" },
  { kind: "approval", label: "Wait for approval", group: "Actions", description: "Pause until a person decides", color: "#6c6089", glyph: "⚑" },
  { kind: "human", label: "Offer human support", group: "Actions", description: "Hand off with full context", color: "#4a5fa0", glyph: "☺" },
  { kind: "subgraph", label: "Subgraph", group: "Actions", description: "No subgraph runtime is configured", color: "#6c6089", glyph: "⧉" },
  { kind: "end", label: "End", group: "Flow", description: "Complete the workflow", color: "#55a178", glyph: "■" },
];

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
  trigger: string;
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
  nodes?: { node_id: string; status: string; output: Record<string, unknown>; error: string }[];
}

export interface ValidationIssue {
  severity: "error" | "warning" | "info";
  message: string;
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

  if (!trigger) issues.push({ severity: "error", message: "Workflow needs a trigger node." });
  if (ends.length === 0) issues.push({ severity: "error", message: "Workflow needs at least one end node." });

  const cycles = findCycles(adjacency);
  cycles.forEach((cycle) => issues.push({ severity: "error", message: `Cycle detected: ${cycle.join(" → ")} → ${cycle[0]}.` }));

  if (trigger) {
    const reachable = reachFrom(trigger.id, adjacency);
    const orphans = ids.filter((id) => id !== trigger.id && !reachable.has(id));
    if (orphans.length > 0) issues.push({ severity: "warning", message: `${orphans.length} node(s) unreachable from the trigger.` });
    const reachableEnd = ends.some((end) => reachable.has(end.id));
    if (ends.length > 0 && !reachableEnd) issues.push({ severity: "error", message: "No end node is reachable from the trigger." });
    nodes.filter((node) => node.data.kind !== "end" && reachable.has(node.id)).forEach((node) => {
      if ((adjacency.get(node.id) ?? []).length === 0) issues.push({ severity: "warning", message: `"${node.data.label}" has no outgoing connection.` });
    });
  }

  if (edges.some((edge) => !idSet.has(edge.source) || !idSet.has(edge.target))) issues.push({ severity: "warning", message: "Some connections reference missing nodes." });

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
