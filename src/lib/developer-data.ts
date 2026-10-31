export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  environment: "Live" | "Test";
  created: string;
  lastUsed: string;
  status: "Active" | "Revoked";
}

export const apiKeys: ApiKey[] = [
  { id: "key-1", name: "Payments service", prefix: "kx_live_4f9a", scopes: ["interactions:read", "payments:write"], environment: "Live", created: "12 Aug 2026", lastUsed: "2 min ago", status: "Active" },
  { id: "key-2", name: "Analytics pipeline", prefix: "kx_live_a1c7", scopes: ["interactions:read", "reports:read"], environment: "Live", created: "03 Jul 2026", lastUsed: "1 hr ago", status: "Active" },
  { id: "key-3", name: "Sandbox experiments", prefix: "kx_test_88b2", scopes: ["interactions:read", "webhooks:write"], environment: "Test", created: "21 Sep 2026", lastUsed: "Yesterday", status: "Active" },
  { id: "key-4", name: "Legacy CRM sync", prefix: "kx_live_02de", scopes: ["contacts:read"], environment: "Live", created: "14 Feb 2026", lastUsed: "3 months ago", status: "Revoked" },
];

export const availableScopes = ["interactions:read", "interactions:write", "payments:write", "reports:read", "webhooks:write", "contacts:read"];

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  environment: "Live" | "Test";
  status: "Active" | "Paused";
  successRate: number;
  lastDelivery: string;
}

export const webhookEndpoints: WebhookEndpoint[] = [
  { id: "wh-1", url: "https://api.northstar.example/hooks/kora", events: ["interaction.completed", "interaction.escalated"], environment: "Live", status: "Active", successRate: 99.2, lastDelivery: "42s ago" },
  { id: "wh-2", url: "https://crm.northstar.example/messages", events: ["interaction.completed"], environment: "Live", status: "Active", successRate: 94.1, lastDelivery: "3 min ago" },
  { id: "wh-3", url: "https://staging.northstar.example/events", events: ["campaign.sent", "campaign.completed"], environment: "Test", status: "Paused", successRate: 88.7, lastDelivery: "2 days ago" },
];

export const webhookEvents = ["interaction.completed", "interaction.escalated", "campaign.sent", "campaign.completed", "payment.rescheduled", "approval.requested"];

export interface Trace {
  id: string;
  endpoint: string;
  method: string;
  status: number;
  durationMs: number;
  time: string;
  spans: { label: string; ms: number; tone: string }[];
}

export const traces: Trace[] = [
  { id: "tr-9f31", endpoint: "/v1/interactions", method: "POST", status: 201, durationMs: 142, time: "10:38:04", spans: [{ label: "auth", ms: 12, tone: "blue" }, { label: "routing", ms: 28, tone: "violet" }, { label: "db.write", ms: 74, tone: "orange" }, { label: "webhook.dispatch", ms: 28, tone: "green" }] },
  { id: "tr-9f30", endpoint: "/v1/payments/reschedule", method: "POST", status: 200, durationMs: 318, time: "10:37:41", spans: [{ label: "auth", ms: 11, tone: "blue" }, { label: "policy.check", ms: 96, tone: "violet" }, { label: "payments.update", ms: 180, tone: "orange" }, { label: "audit.log", ms: 31, tone: "green" }] },
  { id: "tr-9f2f", endpoint: "/v1/interactions", method: "GET", status: 200, durationMs: 41, time: "10:37:20", spans: [{ label: "auth", ms: 9, tone: "blue" }, { label: "db.read", ms: 32, tone: "orange" }] },
  { id: "tr-9f2e", endpoint: "/v1/webhooks/retry", method: "POST", status: 502, durationMs: 5021, time: "10:36:58", spans: [{ label: "auth", ms: 12, tone: "blue" }, { label: "remote.call", ms: 4990, tone: "red" }, { label: "dlq.enqueue", ms: 19, tone: "green" }] },
  { id: "tr-9f2d", endpoint: "/v1/campaigns", method: "POST", status: 201, durationMs: 205, time: "10:36:12", spans: [{ label: "auth", ms: 10, tone: "blue" }, { label: "segmentation", ms: 145, tone: "violet" }, { label: "queue.enqueue", ms: 50, tone: "orange" }] },
];

export interface DlqDelivery {
  id: string;
  endpoint: string;
  event: string;
  attempts: number;
  statusCode: number;
  reason: string;
  failedAt: string;
}

export const dlqDeliveries: DlqDelivery[] = [
  { id: "dlq-2841", endpoint: "https://crm.northstar.example/messages", event: "interaction.completed", attempts: 6, statusCode: 503, reason: "Receiver unavailable", failedAt: "10:36 AM" },
  { id: "dlq-2839", endpoint: "https://api.northstar.example/hooks/kora", event: "interaction.escalated", attempts: 4, statusCode: 500, reason: "Receiver error", failedAt: "09:58 AM" },
  { id: "dlq-2834", endpoint: "https://staging.northstar.example/events", event: "campaign.sent", attempts: 8, statusCode: 408, reason: "Request timed out", failedAt: "Yesterday" },
];

export const dlqPayload = {
  id: "evt_9f31a2c4",
  type: "interaction.completed",
  created: "2026-10-15T10:36:04Z",
  data: {
    interaction_id: "KX-2841",
    channel: "voice",
    queue: "payment_support",
    agent_id: "agt_118",
    customer: { id: "cus_8831", name: "M*** C***" },
    disposition: "resolved_with_followup",
    duration_seconds: 272,
  },
};
