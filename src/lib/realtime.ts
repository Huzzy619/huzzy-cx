"use client";

import { create } from "zustand";

import { apiUrl, getAccessToken, onAccessTokenChange, refreshSession } from "@/lib/api";

/**
 * The one workspace socket per tab (RT-01/02). Components subscribe by frame type; nobody opens their own
 * socket. Frames carry ids; subscribers refetch the record (RT-03). On drop it reconnects with backoff and
 * jitter (RT-10), and `state` drives the connection strip and polling fallbacks.
 *
 * Auth never rides the URL: the first frame is `{type: "auth", token}` and the socket is `live` only after the
 * server answers `auth.ok`. When the access token changes (refresh, or our own pre-expiry refresh) the new token
 * is sent in-band, so the socket survives the access-token TTL. The client pings so the server's heartbeat
 * monitor keeps it open.
 */
export type FrameType =
  | "presence"
  | "offer.created"
  | "offer.cancelled"
  | "offer.expired"
  | "call.ring_cancelled"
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
let authenticated = false;
let attempts = 0;
let retryTimer: number | undefined;
let wanted = false;
let failedTimer: number | undefined;
let pingTimer: number | undefined;
let refreshTimer: number | undefined;
let stopTokenWatch: (() => void) | null = null;

// Close codes shared with the API (apps/common/ws/codes.py).
const CLOSE_UNAUTHENTICATED = 4001;
const CLOSE_FORBIDDEN = 4003;
const CLOSE_REVOKED = 4009;
// Frames the socket layer itself owns; subscribers never see them.
const CONTROL_FRAMES = new Set(["auth.ok", "auth.expired", "auth.revoked", "pong"]);

function socketUrl() {
  return apiUrl("/ws/v1/workspace").replace(/^http/, "ws");
}

function setState(state: ConnectionState) {
  useRealtimeState.getState().set(state);
}

function send(frame: Record<string, unknown>) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(frame));
}

function clearSessionTimers() {
  window.clearInterval(pingTimer);
  window.clearTimeout(refreshTimer);
  pingTimer = undefined;
  refreshTimer = undefined;
}

function onAuthOk(payload: Record<string, unknown>) {
  const wasReconnect = attempts > 0;
  const firstAuth = !authenticated;
  authenticated = true;
  attempts = 0;
  window.clearTimeout(failedTimer);
  setState("live");

  // Ping a little faster than the server's heartbeat interval.
  const interval = Number(payload.heartbeat_interval_s) || 30;
  window.clearInterval(pingTimer);
  pingTimer = window.setInterval(() => send({ type: "ping" }), Math.max(5, interval * 0.8) * 1000);

  // Refresh a minute before the token expires; the token watcher re-auths the socket in-band.
  window.clearTimeout(refreshTimer);
  const expiresAt = typeof payload.expires_at === "string" ? Date.parse(payload.expires_at) : NaN;
  if (!Number.isNaN(expiresAt)) {
    const delay = Math.max(5_000, expiresAt - Date.now() - 60_000);
    refreshTimer = window.setTimeout(() => void refreshSession(), delay);
  }

  // After a drop, every subscriber refetches once so nothing missed stays stale (RT-10).
  if (firstAuth && wasReconnect) reconnectListeners.forEach((listener) => listener());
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
  const ws = new WebSocket(socketUrl());
  socket = ws;
  authenticated = false;
  ws.onopen = () => {
    // Use the freshest token: it may have rotated while the socket was connecting.
    const current = getAccessToken() ?? token;
    ws.send(JSON.stringify({ type: "auth", token: current }));
  };
  ws.onmessage = (event) => {
    try {
      const frame = JSON.parse(event.data as string) as Frame;
      if (frame.type === "auth.ok") onAuthOk(frame.payload ?? {});
      if (CONTROL_FRAMES.has(frame.type)) return;
      handlers.get(frame.type)?.forEach((handler) => handler(frame.payload ?? {}));
    } catch {
      /* ignore malformed frames */
    }
  };
  ws.onclose = (event) => {
    if (socket !== ws) return;
    socket = null;
    authenticated = false;
    clearSessionTimers();
    if (!wanted) return;
    // Forbidden for this role: retrying cannot help.
    if (event.code === CLOSE_FORBIDDEN) {
      window.clearTimeout(failedTimer);
      setState("failed");
      return;
    }
    // Token rejected, expired or revoked: refresh before the next try.
    if (event.code === CLOSE_UNAUTHENTICATED || event.code === CLOSE_REVOKED) void refreshSession();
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
  // A rotated token is sent in-band so the open socket stays authenticated.
  stopTokenWatch = onAccessTokenChange((token) => {
    if (token && authenticated) send({ type: "auth", token });
  });
  void open();
}

export function disconnectRealtime() {
  wanted = false;
  window.clearTimeout(retryTimer);
  window.clearTimeout(failedTimer);
  clearSessionTimers();
  stopTokenWatch?.();
  stopTokenWatch = null;
  authenticated = false;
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
