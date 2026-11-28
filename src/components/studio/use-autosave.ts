"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { SaveStatus } from "@/components/console/save-state";
import { ApiError, tenantApi } from "@/lib/api";
import type { StudioState } from "@/lib/studio";

const IDLE_MS = 1000;

/**
 * INT-43 autosave: 1 s after the last edit, PATCH the draft. The server edits one draft row in place and
 * ignores a save that changes nothing, so this never spams versions. A stale `base_hash` comes back as a
 * conflict instead of overwriting someone else's edit.
 */
export function useAutosave({
  agentId,
  config,
  initial,
  enabled,
}: {
  agentId: string;
  config: Record<string, unknown>;
  initial: { serialized: string | null; state: StudioState | null };
  enabled: boolean;
}) {
  const serialized = JSON.stringify(config);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [message, setMessage] = useState("");
  const [state, setStateRaw] = useState<StudioState | null>(initial.state);
  const stateRef = useRef<StudioState | null>(initial.state);
  const setState = useCallback((next: StudioState | null) => {
    stateRef.current = next;
    setStateRaw(next);
  }, []);
  const lastSaved = useRef<string | null>(initial.serialized);
  const baseHash = useRef<string | null>(initial.state?.draft_hash ?? null);
  const inFlight = useRef<Promise<void> | null>(null);
  const latest = useRef(serialized);
  latest.current = serialized;
  // Never save before the agent has loaded: that would write the empty form over the real draft.
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    lastSaved.current = initial.serialized;
    baseHash.current = initial.state?.draft_hash ?? null;
    setState(initial.state);
  }, [initial, setState]);

  const save = useCallback(async () => {
    if (!enabledRef.current) return;
    if (inFlight.current) await inFlight.current;
    const body = latest.current;
    if (body === lastSaved.current) {
      setStatus("saved");
      return;
    }
    setStatus("saving");
    setMessage("");
    const run = (async () => {
      try {
        const next = await tenantApi<StudioState>(`/voice-agents/${agentId}/draft`, {
          method: "PATCH",
          body: JSON.stringify({ config: JSON.parse(body), base_hash: baseHash.current }),
        });
        lastSaved.current = body;
        baseHash.current = next.draft_hash;
        setState(next);
        setStatus(latest.current === body ? "saved" : "unsaved");
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 409) {
          setStatus("conflict");
        } else {
          setStatus("error");
        }
        setMessage(caught instanceof ApiError ? caught.message : "Couldn’t save the draft.");
      }
    })();
    inFlight.current = run;
    await run;
    inFlight.current = null;
  }, [agentId, setState]);

  useEffect(() => {
    if (!enabled || serialized === lastSaved.current) return;
    setStatus((current) => (current === "conflict" ? current : "unsaved"));
    const timer = window.setTimeout(() => void save(), IDLE_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, serialized, save]);

  /** Save now (before publish or a test run). Returns the studio state, or null when saving failed. */
  const flush = useCallback(async (): Promise<StudioState | null> => {
    if (!enabledRef.current) return null;
    if (latest.current !== lastSaved.current) await save();
    return latest.current === lastSaved.current ? stateRef.current : null;
  }, [save]);

  return { status, message, state, setState, retry: save, flush };
}
