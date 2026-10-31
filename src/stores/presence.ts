import { create } from "zustand";

export type PresenceState = "offline" | "available" | "ringing" | "busy" | "after_call_work" | "break" | "away";
export type DeliveryMode = "webrtc" | "sip_device" | "pstn_forward";

export interface PresenceStore {
  state: PresenceState;
  reasonCode: string;
  deliveryMode: DeliveryMode;
  heartbeatHealthy: boolean;
  setPresence: (state: PresenceState, reason?: string) => void;
  setDeliveryMode: (mode: DeliveryMode) => void;
  reportHeartbeatAck: () => void;
}

export const usePresenceStore = create<PresenceStore>((set) => ({
  state: "available",
  reasonCode: "",
  deliveryMode: "webrtc",
  heartbeatHealthy: true,
  setPresence: (state, reason = "") => set({ state, reasonCode: reason }),
  setDeliveryMode: (deliveryMode) => set({ deliveryMode }),
  reportHeartbeatAck: () => set({ heartbeatHealthy: true }),
}));
