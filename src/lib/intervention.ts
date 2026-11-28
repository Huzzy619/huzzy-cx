import { tenantApi } from "@/lib/api";

/** Supervisor intervention modes (S26 · INT §8). The API enforces who hears whom in LiveKit. */
export type InterventionMode = "monitor" | "whisper" | "barge" | "takeover";

export const INTERVENTION_MODES: InterventionMode[] = ["monitor", "whisper", "barge", "takeover"];

export const MODE_LABEL: Record<InterventionMode, string> = {
  monitor: "Monitor",
  whisper: "Whisper",
  barge: "Barge",
  takeover: "Take over",
};

export interface InterventionState {
  id: string;
  interaction_id: string;
  mode: InterventionMode;
  mode_history: { mode: InterventionMode; at: string }[];
  agent_name: string;
  started_at: string | null;
  ended_at: string | null;
  ended_reason: string;
  can_publish?: boolean;
  token?: string;
  livekit_url?: string;
}

/** Strip tone per mode (INT-82: never coral or violet). */
export const MODE_TONE: Record<InterventionMode, string> = {
  monitor: "border-info/40 bg-info-bg text-info",
  whisper: "border-degraded/40 bg-degraded-bg text-degraded",
  barge: "border-critical/40 bg-critical-bg text-critical",
  takeover: "border-critical/40 bg-critical-bg text-critical",
};

export function speaks(mode: InterventionMode): boolean {
  return mode !== "monitor";
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "the agent";
}

/** Who hears the supervisor, in plain words (INT-80). */
export function supervisorAudienceCopy(mode: InterventionMode, agentName: string): string {
  const agent = agentName ? firstName(agentName) : "the agent";
  switch (mode) {
    case "monitor":
      return "Nobody can hear you. You’re listening only.";
    case "whisper":
      return `Only ${agent} can hear you`;
    case "barge":
      return "Everyone on the call can hear you";
    case "takeover":
      return `You own this call. ${agent === "the agent" ? "The agent has" : `${agent} has`} left.`;
  }
}

/** What the agent sees when a supervisor intervenes on their call. */
export function agentAudienceCopy(mode: InterventionMode): string {
  switch (mode) {
    case "monitor":
      return "A supervisor is listening to this call.";
    case "whisper":
      return "Your supervisor is whispering. Only you can hear them.";
    case "barge":
      return "Your supervisor joined the call. Everyone can hear them.";
    case "takeover":
      return "Your supervisor took over this call.";
  }
}

export function startIntervention(interactionId: string, mode: InterventionMode) {
  return tenantApi<InterventionState>(`/interactions/${interactionId}/interventions`, { method: "POST", body: JSON.stringify({ mode }) });
}

export function changeIntervention(id: string, mode: InterventionMode) {
  return tenantApi<InterventionState>(`/interventions/${id}`, { method: "PATCH", body: JSON.stringify({ mode }) });
}

export function syncIntervention(id: string) {
  return tenantApi<InterventionState>(`/interventions/${id}/sync`, { method: "POST" });
}

export function stopIntervention(id: string) {
  return tenantApi<InterventionState>(`/interventions/${id}`, { method: "DELETE" });
}
