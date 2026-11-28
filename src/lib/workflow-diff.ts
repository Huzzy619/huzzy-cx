import { kindConfigFields, type NodeKind, type WorkflowDocument } from "@/lib/workflow-types";

export type NodeChange = "added" | "removed" | "changed";

export interface WorkflowDiff {
  /** Node id → how it differs from the live version. */
  nodes: Map<string, NodeChange>;
  /** Per changed node: the inspector fields that differ ("Label", "Queue", …). */
  fields: Map<string, string[]>;
  /** Steps that exist only in the live version, so the canvas can show them as ghosts. */
  removedNodes: WorkflowDocument["nodes"];
  edgesAdded: number;
  edgesRemoved: number;
  edgesRelabelled: number;
  /** Labels to show in the list, by node id (draft label, or live label for removed steps). */
  labels: Map<string, string>;
  empty: boolean;
}

function fieldLabel(kind: NodeKind, key: string): string {
  return kindConfigFields[kind]?.find((field) => field.key === key)?.label ?? key;
}

/** DAG-41: what publishing would change, comparing the draft to the live version node by node. */
export function diffDocuments(live: WorkflowDocument | null, draft: WorkflowDocument): WorkflowDiff {
  const before = new Map((live?.nodes ?? []).map((node) => [node.id, node]));
  const after = new Map(draft.nodes.map((node) => [node.id, node]));
  const nodes = new Map<string, NodeChange>();
  const fields = new Map<string, string[]>();
  const labels = new Map<string, string>();
  const removedNodes: WorkflowDocument["nodes"] = [];

  for (const [id, node] of after) {
    labels.set(id, node.data.label);
    const old = before.get(id);
    if (!old) {
      nodes.set(id, "added");
      continue;
    }
    const changed: string[] = [];
    if (old.data.kind !== node.data.kind) changed.push("Step type");
    if ((old.data.label ?? "") !== (node.data.label ?? "")) changed.push("Label");
    const keys = new Set([...Object.keys(old.data.config ?? {}), ...Object.keys(node.data.config ?? {})]);
    for (const key of keys) {
      if ((old.data.config?.[key] ?? "") !== (node.data.config?.[key] ?? "")) changed.push(fieldLabel(node.data.kind, key));
    }
    if (changed.length) {
      nodes.set(id, "changed");
      fields.set(id, changed);
    }
  }
  for (const [id, node] of before) {
    if (after.has(id)) continue;
    nodes.set(id, "removed");
    labels.set(id, node.data.label);
    removedNodes.push(node);
  }

  const edgeKey = (edge: { source: string; target: string }) => `${edge.source}→${edge.target}`;
  const oldEdges = new Map((live?.edges ?? []).map((edge) => [edgeKey(edge), String(edge.label ?? "")]));
  const newEdges = new Map(draft.edges.map((edge) => [edgeKey(edge), String(edge.label ?? "")]));
  let edgesAdded = 0;
  let edgesRemoved = 0;
  let edgesRelabelled = 0;
  for (const [key, label] of newEdges) {
    if (!oldEdges.has(key)) edgesAdded += 1;
    else if (oldEdges.get(key) !== label) edgesRelabelled += 1;
  }
  for (const key of oldEdges.keys()) if (!newEdges.has(key)) edgesRemoved += 1;

  return {
    nodes,
    fields,
    removedNodes,
    edgesAdded,
    edgesRemoved,
    edgesRelabelled,
    labels,
    empty: nodes.size === 0 && edgesAdded + edgesRemoved + edgesRelabelled === 0,
  };
}
