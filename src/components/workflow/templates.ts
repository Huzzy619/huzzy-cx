import type { Edge } from "@xyflow/react";

import type { NodeKind, WorkflowNode } from "@/lib/workflow-types";

export const COL = 255;
export const ROW = 120;

export type TemplateKey = "blank" | "agent" | "agent-human" | "verify-route" | "approval-refund";

export interface WorkflowTemplate {
  key: TemplateKey;
  name: string;
  description: string;
}

/**
 * DAG-25: starting points built from real node kinds only. They are front-end definitions, never rows in
 * the workflow list, and carry no tenant data (the agent version is filled from the designer's own agents).
 */
export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  { key: "blank", name: "Blank", description: "An empty canvas. Add a Trigger, your steps, and an End." },
  { key: "agent", name: "Answer with an AI agent", description: "Inbound call → AI agent → resolved, or escalate if it gets stuck." },
  { key: "agent-human", name: "Agent with human fallback", description: "Inbound call → AI agent; if it can’t continue or hands off, escalate to a queue." },
  { key: "verify-route", name: "Verify then route", description: "Inbound call → verify identity → verified callers go to the agent, others to a person." },
  { key: "approval-refund", name: "Approval before refund", description: "AI agent gathers the request → a person approves → the refund action runs." },
];

function mk(id: string, kind: NodeKind, label: string, config: Record<string, string>, col: number, row = 0): WorkflowNode {
  return { id, type: "cx", position: { x: 80 + col * COL, y: 80 + row * ROW }, data: { kind, label, config } };
}

function edge(source: string, target: string, label = ""): Edge {
  return { id: `e-${source}-${target}`, source, target, label };
}

export function buildTemplate(key: TemplateKey, agentVersion: string): { nodes: WorkflowNode[]; edges: Edge[] } {
  const agentConfig = (exits: string) => ({ agent_version_id: agentVersion, channel: "voice", exit_on: exits });
  const trigger = mk("t-trigger", "trigger", "Inbound call", { event: "inbound.voice" }, 0);
  switch (key) {
    case "blank":
      return { nodes: [], edges: [] };
    case "agent": {
      const agent = mk("t-agent", "agent", "AI agent", agentConfig("end_interaction,handoff,fallback"), 1);
      const done = mk("t-end", "end", "Resolved", { outcome: "resolved" }, 2);
      const escalate = mk("t-escalate", "end", "Escalated", { outcome: "escalated" }, 2, 1);
      return {
        nodes: [trigger, agent, done, escalate],
        edges: [edge("t-trigger", "t-agent"), edge("t-agent", "t-end", "end_interaction"), edge("t-agent", "t-escalate", "fallback")],
      };
    }
    case "agent-human": {
      const agent = mk("t-agent", "agent", "AI agent", agentConfig("end_interaction,fallback"), 1);
      const done = mk("t-end", "end", "Resolved", { outcome: "resolved" }, 3);
      const human = mk("t-human", "human", "Escalate to a person", { queue: "" }, 2, 1);
      const escalated = mk("t-escalated", "end", "Escalated", { outcome: "escalated" }, 3, 1);
      return {
        nodes: [trigger, agent, human, done, escalated],
        edges: [
          edge("t-trigger", "t-agent"),
          edge("t-agent", "t-end", "end_interaction"),
          edge("t-agent", "t-human", "fallback"),
          edge("t-human", "t-escalated"),
        ],
      };
    }
    case "verify-route": {
      const verify = mk("t-verify", "verify", "Verify identity", { method: "otp" }, 1);
      const check = mk("t-check", "condition", "Verified?", { expression: "state.verified == true" }, 2);
      const agent = mk("t-agent", "agent", "AI agent", agentConfig("end_interaction,fallback"), 3);
      const human = mk("t-human", "human", "Escalate to a person", { queue: "" }, 3, 1);
      const done = mk("t-end", "end", "Resolved", { outcome: "resolved" }, 4);
      const escalated = mk("t-escalated", "end", "Escalated", { outcome: "escalated" }, 4, 1);
      return {
        nodes: [trigger, verify, check, agent, human, done, escalated],
        edges: [
          edge("t-trigger", "t-verify"),
          edge("t-verify", "t-check"),
          edge("t-check", "t-agent", "true"),
          edge("t-check", "t-human", "false"),
          edge("t-agent", "t-end", "end_interaction"),
          edge("t-agent", "t-human", "fallback"),
          edge("t-human", "t-escalated"),
        ],
      };
    }
    case "approval-refund": {
      const agent = mk("t-agent", "agent", "Take the refund request", agentConfig("end_interaction,fallback"), 1);
      const approval = mk("t-approval", "approval", "Supervisor approves", { action: "refund", amount: "" }, 2);
      const action = mk("t-action", "action", "Issue refund", { operation: "refund", policy: "" }, 3);
      const done = mk("t-end", "end", "Refunded", { outcome: "resolved" }, 4);
      const rejected = mk("t-rejected", "end", "Refund declined", { outcome: "escalated" }, 4, 1);
      const human = mk("t-human", "human", "Escalate to a person", { queue: "" }, 2, 2);
      const escalated = mk("t-escalated", "end", "Escalated", { outcome: "escalated" }, 4, 2);
      return {
        nodes: [trigger, agent, approval, action, done, rejected, human, escalated],
        edges: [
          edge("t-trigger", "t-agent"),
          edge("t-agent", "t-approval", "end_interaction"),
          edge("t-agent", "t-human", "fallback"),
          edge("t-approval", "t-action"),
          edge("t-approval", "t-rejected", "rejected"),
          edge("t-action", "t-end"),
          edge("t-human", "t-escalated"),
        ],
      };
    }
  }
}

/** The document shape the API stores. */
export function documentOf(nodes: WorkflowNode[], edges: Edge[]) {
  return {
    schema_version: 1,
    nodes: nodes.map((node) => ({
      id: node.id,
      type: "cx" as const,
      position: node.position,
      data: { kind: node.data.kind, label: node.data.label, config: node.data.config },
    })),
    edges: edges.map((item) => ({
      id: item.id,
      source: item.source,
      target: item.target,
      ...(item.label ? { label: String(item.label) } : {}),
    })),
  };
}
