import { create } from "zustand";

export interface SoftphoneStore {
  isMuted: boolean;
  isOnHold: boolean;
  selectedInputDevice: string;
  selectedOutputDevice: string;
  packetLossPercent: number;
  roundTripTimeMs: number;
  dtmfBuffer: string;
  degraded: boolean;
  degradeDismissed: boolean;
  toggleMute: () => void;
  toggleHold: () => void;
  sendDtmfTone: (digit: string) => void;
  setTelemetry: (packetLossPercent: number, roundTripTimeMs: number) => void;
  setDegraded: (degraded: boolean) => void;
  dismissDegrade: () => void;
  reset: () => void;
}

export const useSoftphoneStore = create<SoftphoneStore>((set) => ({
  isMuted: false,
  isOnHold: false,
  selectedInputDevice: "Default microphone",
  selectedOutputDevice: "Default speakers",
  packetLossPercent: 0.3,
  roundTripTimeMs: 42,
  dtmfBuffer: "",
  degraded: false,
  degradeDismissed: false,
  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),
  toggleHold: () => set((s) => ({ isOnHold: !s.isOnHold })),
  sendDtmfTone: (digit) => set((s) => ({ dtmfBuffer: (s.dtmfBuffer + digit).slice(-14) })),
  setTelemetry: (packetLossPercent, roundTripTimeMs) => set({ packetLossPercent, roundTripTimeMs }),
  setDegraded: (degraded) => set({ degraded, degradeDismissed: false }),
  dismissDegrade: () => set({ degradeDismissed: true }),
  reset: () => set({ isMuted: false, isOnHold: false, dtmfBuffer: "", degraded: false, degradeDismissed: false }),
}));
