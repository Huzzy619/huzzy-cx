"use client";

import { create } from "zustand";

import { apiUrl, getAccessToken, refreshSession } from "@/lib/api";

/**
 * The one workspace socket per tab (RT-01/02). Components subscribe by frame type; nobody opens their own
 * socket. Frames carry ids; subscribers refetch the record (RT-03). On drop it reconnects with backoff and
 * jitter (RT-10), and `state` drives the connection strip and polling fallbacks.
 */
export type FrameType =
  | "presence"
  | "offer.created"
  | "offer.cancelled"
  | "offer.expired"
  | "summary.ready"
  | "notification.toast"
  | "interaction.updated"
  | "intervention.started"
  | "intervention.changed"
  | "intervention.ended"
  | "workflow_run.updated"
  | "campaign.updated"
  | "suite_run.updated";

export type Frame = { type: FrameType | string; payload: Record<string, unknown> };
export type ConnectionState = "idle" | "connecting" | "live" | "reconnecting" | "failed";

type Handler = (payload: Record<string, unknown>) => void;

export const useRealtimeState = create<{ state: ConnectionState; since: number | null; set: (s: ConnectionState) => void }>(
  (set) => ({
    state: "idle",
    since: null,
    set: (state) => set((current) => (current.state === state ? current : { state, since: Date.now() })),
  }),
);

const handlers = new Map<string, Set<Handler>>();
const reconnectListeners = new Set<() => void>();
let socket: WebSocket | null = null;
let attempts = 0;
let retryTimer: number | undefined;
let wanted = false;
let failedTimer: number | undefined;

function socketUrl(token: string) {
  const http = apiUrl("/ws/v1/workspace");
  return `${http.replace(/^http/, "ws")}?token=${encodeURIComponent(token)}`;
}

function setState(state: ConnectionState) {
  useRealtimeState.getState().set(state);
}

async function open() {
  if (!wanted || typeof window === "undefined") return;
  let token = getAccessToken();
  if (!token) token = (await refreshSession())?.access_token ?? null;
  if (!token || !wanted) {
    scheduleReconnect();
    return;
  }
  setState(attempts === 0 ? "connecting" : "reconnecting");
  const ws = new WebSocket(socketUrl(token));
  socket = ws;
  ws.onopen = () => {
    const wasReconnect = attempts > 0;
    attempts = 0;
    window.clearTimeout(failedTimer);
    setState("live");
    // After a drop, every subscriber refetches once so nothing missed stays stale (RT-10).
    if (wasReconnect) reconnectListeners.forEach((listener) => listener());
  };
  ws.onmessage = (event) => {
    try {
      const frame = JSON.parse(event.data as string) as Frame;
      handlers.get(frame.type)?.forEach((handler) => handler(frame.payload ?? {}));
    } catch {
      /* ignore malformed frames */
    }
  };
  ws.onclose = (event) => {
    if (socket === ws) socket = null;
    if (!wanted) return;
    // 4001 = token rejected: refresh before the next try.
    if (event.code === 4001) void refreshSession();
    scheduleReconnect();
  };
}

function scheduleReconnect() {
  if (!wanted) return;
  attempts += 1;
  setState("reconnecting");
  // After a minute of failures, say so plainly (RT §3 "Failed").
  if (attempts === 1) {
    window.clearTimeout(failedTimer);
    failedTimer = window.setTimeout(() => {
      if (useRealtimeState.getState().state !== "live") setState("failed");
    }, 60_000);
  }
  const base = Math.min(30_000, 1000 * 2 ** Math.min(attempts - 1, 5));
  const delay = base / 2 + Math.random() * (base / 2);
  window.clearTimeout(retryTimer);
  retryTimer = window.setTimeout(() => void open(), delay);
}

/** Start the socket (idempotent). The console shell calls this once a session exists. */
export function connectRealtime() {
  if (wanted) return;
  wanted = true;
  attempts = 0;
  void open();
}

export function disconnectRealtime() {
  wanted = false;
  window.clearTimeout(retryTimer);
  window.clearTimeout(failedTimer);
  socket?.close();
  socket = null;
  setState("idle");
}

/** Subscribe to one frame type; returns the unsubscribe function. */
export function subscribe(type: FrameType, handler: Handler): () => void {
  const set = handlers.get(type) ?? new Set<Handler>();
  set.add(handler);
  handlers.set(type, set);
  return () => set.delete(handler);
}

/** Called after a reconnect, so a subscriber can refetch what it shows. */
export function onReconnect(listener: () => void): () => void {
  reconnectListeners.add(listener);
  return () => reconnectListeners.delete(listener);
}

// Test hook (RT-61): lets Cypress drop the socket to exercise reconnect and fallbacks.
if (typeof window !== "undefined") {
  (window as unknown as { __koraRealtime?: unknown }).__koraRealtime = {
    close: () => socket?.close(4000, "test"),
    state: () => useRealtimeState.getState().state,
    // Delivers a frame to subscribers exactly as the socket would (S26 agent-view spec).
    emit: (frame: Frame) => handlers.get(frame.type)?.forEach((handler) => handler(frame.payload ?? {})),
  };
}
