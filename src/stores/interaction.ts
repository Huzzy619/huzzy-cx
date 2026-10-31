import { create } from "zustand";

export interface CallInfo {
  id: string;
  customer: string;
  initials: string;
  phone: string;
  queue: string;
  direction: "Inbound" | "Outbound";
  startedAt: number;
}

export interface ScreenPopData {
  customer: string;
  initials: string;
  phone: string;
  kyc: string;
  verification: "Cleared" | "Pending" | "Failed";
  intent: string;
  details: string;
  reference: string;
  status: string;
}

export interface WhatsAppThread {
  id: string;
  name: string;
  initials: string;
  color: string;
  waitingSeconds: number;
  preview: string;
  messages: { from: "customer" | "agent"; text: string; time: string }[];
}

export interface SttLine {
  time: string;
  speaker: "Customer" | "Agent" | "System";
  text: string;
}

export interface IncomingOffer {
  id: string;
  queue: string;
  customer: string;
  initials: string;
  waitedSeconds: number;
}

interface InteractionStore {
  offer: IncomingOffer | null;
  call: CallInfo | null;
  callSeconds: number;
  activeWhatsAppIds: string[];
  selectedChatId: string | null;
  acwSeconds: number;
  acwOpen: boolean;
  wrapUpDisposition: string;
  wrapUpSummary: string;
  sttLines: SttLine[];
  screenPop: ScreenPopData | null;
  ringOffer: (offer: IncomingOffer) => void;
  clearOffer: () => void;
  startCall: (call: CallInfo, screenPop: ScreenPopData) => void;
  tickCall: () => void;
  endCall: () => void;
  openAcw: (suggestedDisposition: string, suggestedSummary: string) => void;
  setDisposition: (value: string) => void;
  setSummary: (value: string) => void;
  tickAcw: () => void;
  submitWrapUp: () => void;
  openWhatsAppTab: (thread: WhatsAppThread) => void;
  closeWhatsAppTab: (threadId: string) => void;
  selectChat: (threadId: string | null) => void;
  pushStt: (line: SttLine) => void;
}

export const useInteractionStore = create<InteractionStore>((set) => ({
  offer: null,
  call: null,
  callSeconds: 0,
  activeWhatsAppIds: [],
  selectedChatId: null,
  acwSeconds: 0,
  acwOpen: false,
  wrapUpDisposition: "",
  wrapUpSummary: "",
  sttLines: [],
  screenPop: null,
  ringOffer: (offer) => set({ offer }),
  clearOffer: () => set({ offer: null }),
  startCall: (call, screenPop) => set({ call, screenPop, callSeconds: 0, sttLines: [] }),
  tickCall: () => set((s) => ({ callSeconds: s.callSeconds + 1 })),
  endCall: () => set({ call: null, selectedChatId: null }),
  openAcw: (wrapUpDisposition, wrapUpSummary) => set({ acwOpen: true, acwSeconds: 0, wrapUpDisposition, wrapUpSummary }),
  setDisposition: (wrapUpDisposition) => set({ wrapUpDisposition }),
  setSummary: (wrapUpSummary) => set({ wrapUpSummary }),
  tickAcw: () => set((s) => ({ acwSeconds: s.acwSeconds + 1 })),
  submitWrapUp: () => set({ acwOpen: false, acwSeconds: 0, wrapUpDisposition: "", wrapUpSummary: "", sttLines: [], screenPop: null }),
  openWhatsAppTab: (thread) => set((s) => ({ activeWhatsAppIds: s.activeWhatsAppIds.includes(thread.id) ? s.activeWhatsAppIds : [...s.activeWhatsAppIds, thread.id], selectedChatId: thread.id })),
  closeWhatsAppTab: (threadId) => set((s) => ({ activeWhatsAppIds: s.activeWhatsAppIds.filter((id) => id !== threadId), selectedChatId: s.selectedChatId === threadId ? null : s.selectedChatId })),
  selectChat: (selectedChatId) => set({ selectedChatId }),
  pushStt: (line) => set((s) => ({ sttLines: [...s.sttLines, line] })),
}));
