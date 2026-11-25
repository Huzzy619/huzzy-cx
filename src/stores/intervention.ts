import { create } from "zustand";

/**
 * Supervisor intervention state. Only Monitor (listen-only) has backend support today
 * (`POST /workspace/interactions/{id}/listen`). Whisper, Barge and Takeover are not offered
 * until the API can enforce who hears whom.
 */
export interface MonitorSession {
  interactionId: string;
  customerName: string;
  url: string;
  token: string;
}

interface InterventionStore {
  monitor: MonitorSession | null;
  start: (session: MonitorSession) => void;
  stop: () => void;
}

export const useInterventionStore = create<InterventionStore>((set) => ({
  monitor: null,
  start: (monitor) => set({ monitor }),
  stop: () => set({ monitor: null }),
}));
