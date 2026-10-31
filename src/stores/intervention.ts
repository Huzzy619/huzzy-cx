import { create } from "zustand";

export type InterventionMode = "monitor" | "whisper" | "barge" | "takeover";

export interface InterventionStore {
  mode: InterventionMode | null;
  supervisor: string;
  agentName: string;
  start: (mode: InterventionMode, supervisor: string, agentName: string) => void;
  stop: () => void;
}

export const useInterventionStore = create<InterventionStore>((set) => ({
  mode: null,
  supervisor: "Amaka Nwosu",
  agentName: "",
  start: (mode, supervisor, agentName) => set({ mode, supervisor, agentName }),
  stop: () => set({ mode: null, agentName: "" }),
}));
