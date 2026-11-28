import { tenantApi, tenantPage } from "@/lib/api";

export type Offer = {
  id: string;
  interaction_id: string;
  status: string;
  queue_id: string | null;
  from_number: string;
  customer_ref: string;
  is_simulation?: boolean;
  created_at?: string;
  /** Context before accept (S17, SPACE-30). */
  expires_at?: string;
  handoff_reason?: string | null;
  summary_line?: string | null;
  verification_state?: VerificationState;
};

/** ID&V is four-state, never a bare boolean (INT-33). */
export type VerificationState = "cleared" | "pending" | "failed" | "unknown";

export const VERIFICATION_LABEL: Record<VerificationState, string> = {
  cleared: "ID&V cleared",
  pending: "ID&V pending",
  failed: "ID&V failed",
  unknown: "ID&V unknown",
};

export type Disposition = { code: string; label: string; counts_as_resolved: boolean };

export const loadDispositions = () => tenantApi<Disposition[]>("/workspace/dispositions");

export type ScreenPop = {
  interaction_id: string;
  status: string;
  from_number: string;
  customer_ref: string;
  customer_verified: boolean;
  queue_id: string | null;
  room_name: string;
  tools: { tool_name: string; status: string; summary: unknown }[];
  decision_trace: Record<string, unknown>[];
  verification_state?: VerificationState;
  handoff_reason?: string | null;
  recent_interactions?: { id: string; channel: string; status: string; disposition_code: string; started_at: string | null }[];
};

export type JoinInfo = {
  assignment_id: string;
  interaction_id: string;
  room_name: string;
  token: string;
  livekit_url: string;
  can_publish: boolean;
  /** False when the platform could not take the AI out of the room. */
  assistant_removed?: boolean;
};

export type InteractionContext = {
  id: string;
  channel: string;
  status: string;
  customer?: { id: string; display_name: string } | null;
  queue?: { id: string; name: string } | null;
  started_at?: string | null;
};

export type TimelineEvent = {
  id: string;
  at: number;
  kind: "system" | "ai" | "tool" | "caller" | "agent";
  text: string;
  /** Tool inputs and outputs, shown under the step (studio Try it). */
  detail?: string;
};

/** Outcomes an agent can record. "resolved" / "escalated" feed Reports. */
export const WRAP_UP_CODES = [
  { value: "resolved", label: "Resolved" },
  { value: "follow_up", label: "Resolved, follow-up needed" },
  { value: "escalated", label: "Escalated further" },
  { value: "no_resolution", label: "Could not resolve" },
  { value: "wrong_number", label: "Wrong number / not a customer" },
] as const;

export const loadOffers = () => tenantPage<Offer>("/workspace/offers");
export const loadScreenPop = (interactionId: string) =>
  tenantApi<ScreenPop>(`/workspace/interactions/${interactionId}/screen-pop`);
export const loadInteractionContext = (interactionId: string) =>
  tenantApi<InteractionContext>(`/interactions/${interactionId}`);

export type QueueOption = { id: string; name: string };

/** All queues across contact centres, for offer labels and transfer targets. */
export async function loadQueues(): Promise<QueueOption[]> {
  const centres = await tenantPage<{ id: string; name: string }>("/contact-centres");
  const nested = await Promise.all(
    centres.map(async (centre) => {
      const rows = await tenantPage<{ id: string; name: string }>(`/contact-centres/${centre.id}/queues`).catch(() => []);
      return rows.map((queue) => ({ id: queue.id, name: centres.length > 1 ? `${centre.name} · ${queue.name}` : queue.name }));
    }),
  );
  return nested.flat();
}

const REASON_KEYS = ["handoff_reason", "reason", "exit_reason", "summary", "message", "text", "event", "type"] as const;

/** Turn an AI decision-trace entry (free-form object) into one readable line. */
export function describeTrace(entry: Record<string, unknown>): string {
  for (const key of REASON_KEYS) {
    const value = entry[key];
    if (typeof value === "string" && value.trim()) return value.replace(/_/g, " ");
  }
  const first = Object.values(entry).find((value) => typeof value === "string" && value);
  return typeof first === "string" ? first.replace(/_/g, " ") : "AI agent step";
}

export function handoffReason(trace: Record<string, unknown>[]): string {
  for (const entry of [...trace].reverse()) {
    const reason = entry.handoff_reason ?? entry.reason ?? entry.exit_reason;
    if (typeof reason === "string" && reason.trim()) return reason.replace(/_/g, " ");
  }
  return "The AI agent handed this conversation to a person.";
}

/** A messaging conversation as the desk shows it (S21 · SPACE-17). */
export type ThreadMessage = { id: string; direction: "inbound" | "outbound"; body: string; status: string; created_at: string | null };
export type DeskConversation = {
  interaction_id: string;
  channel: string;
  messaging: boolean;
  messages: ThreadMessage[];
  templates: { id: string; name: string; locale: string }[];
  window_applies: boolean;
  window_open: boolean;
  window_expires_at: string | null;
};

export const loadConversation = (interactionId: string) =>
  tenantApi<DeskConversation>(`/interactions/${interactionId}/conversation`);

/** Channels whose desk is a thread with a composer instead of a call. */
export const MESSAGING_CHANNELS = new Set(["whatsapp", "webchat", "instagram"]);
