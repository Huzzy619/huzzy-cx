import { create } from "zustand";

import type { InterventionMode } from "@/lib/intervention";

/**
 * Supervisor intervention state (S26). One intervention at a time. The LiveKit room lives
 * in the shell strip so it survives navigation; mode changes go through the API, which
 * updates the supervisor's permissions in place (no rejoin, INT-80).
 */
export interface InterventionSession {
  id: string;
  interactionId: string;
  customerName: string;
  agentName: string;
  mode: InterventionMode;
  url: string;
  token: string;
  startedAt: number;
}

interface InterventionStore {
  session: InterventionSession | null;
  /** Supervisor asked for their own mic off while in a speaking mode. */
  micMuted: boolean;
  /** Last error from a mode change, shown in the strip. */
  error: string;
  start: (session: InterventionSession) => void;
  setMode: (mode: InterventionMode) => void;
  setMicMuted: (muted: boolean) => void;
  setError: (error: string) => void;
  stop: () => void;
}

export const useInterventionStore = create<InterventionStore>((set) => ({
  session: null,
  micMuted: false,
  error: "",
  start: (session) => set({ session, micMuted: false, error: "" }),
  setMode: (mode) => set((state) => (state.session ? { session: { ...state.session, mode }, error: "" } : state)),
  setMicMuted: (micMuted) => set({ micMuted }),
  setError: (error) => set({ error }),
  stop: () => set({ session: null, micMuted: false, error: "" }),
}));
