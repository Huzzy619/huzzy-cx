"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { Timeline } from "@/components/desk/timeline";
import { SuitePanel } from "@/components/studio/suite-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, tenantApi } from "@/lib/api";
import type { TimelineEvent } from "@/lib/desk";
import type { StudioState } from "@/lib/studio";
import { cn } from "@/lib/utils";

const VoiceAgentSession = dynamic(
  () => import("@/components/voice-agent-session").then((mod) => mod.VoiceAgentSession),
  { ssr: false },
);

type StartSession = {
  token: string;
  room_name: string;
  livekit_url: string;
  voice_agent_version_id: string;
  provider_call_id: string;
};
type ChatRow = { role: string; content: string };

export type TryItTab = "call" | "chat" | "suite";

/**
 * STUDIO-10/14: the persistent Try it panel. It sits beside the section being edited, so the designer can
 * change the greeting and test it without leaving the section. Tests run against the autosaved draft.
 */
export function TryItPanel({
  agentId,
  loaded,
  mode,
  ensureDraft,
  studio,
  onScenarioCreated,
  suiteVersion,
  initialTab,
  greeting,
}: {
  agentId: string;
  loaded: boolean;
  mode: "voice" | "text" | "both";
  /** Saves pending edits; returns the version id tests should use, or null when saving failed. */
  ensureDraft: () => Promise<string | null>;
  studio: StudioState | null;
  onScenarioCreated: () => void;
  /** Bumped when scenarios change elsewhere (e.g. "Save as scenario"). */
  suiteVersion: number;
  /** ?try=1 from activation (ACT-02) opens straight on the chat. */
  initialTab?: TryItTab;
  /** Shown before the first message so a new owner sees the agent speak first (ACT-02). */
  greeting?: string;
}) {
  const showVoice = mode === "voice" || mode === "both";
  const showChat = mode === "text" || mode === "both";
  const [tab, setTab] = useState<TryItTab>(
    initialTab === "chat" && showChat ? "chat" : showChat && !showVoice ? "chat" : showVoice ? "call" : "suite",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState<StartSession | null>(null);
  const [thread, setThread] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState("");
  const [messages, setMessages] = useState<ChatRow[]>([]);
  const [saved, setSaved] = useState("");

  async function startCall() {
    setBusy(true);
    setError("");
    try {
      const versionId = await ensureDraft();
      if (!versionId) return;
      setSession(
        await tenantApi<StartSession>(`/voice-agents/${agentId}/start-session`, {
          method: "POST",
          body: JSON.stringify({ version_id: versionId }),
        }),
      );
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not start the test call.");
    } finally {
      setBusy(false);
    }
  }

  async function endCall() {
    const current = session;
    setSession(null);
    if (!current?.provider_call_id) return;
    try {
      await tenantApi(`/voice-agents/${agentId}/end-session`, {
        method: "POST",
        body: JSON.stringify({ provider_call_id: current.provider_call_id, reason: "designer_ended" }),
      });
    } catch {
      // The worker may already have closed the room.
    }
  }

  async function send() {
    if (!input.trim() || busy) return;
    const sent = input.trim();
    setBusy(true);
    setError("");
    setPending(sent);
    setInput("");
    try {
      const versionId = await ensureDraft();
      if (!versionId) {
        setInput(sent);
        return;
      }
      const result = await tenantApi<{ thread_id: string; messages: ChatRow[] }>(
        `/voice-agents/${agentId}/test-chat`,
        { method: "POST", body: JSON.stringify({ message: sent, thread_id: thread, version_id: versionId }) },
      );
      setThread(result.thread_id);
      setMessages(result.messages);
    } catch (caught) {
      setInput(sent);
      setError(caught instanceof ApiError ? caught.message : "Chat test failed.");
    } finally {
      setPending("");
      setBusy(false);
    }
  }

  async function saveAsScenario() {
    const callerLines = messages.filter((row) => row.role === "user").map((row) => row.content);
    if (!callerLines.length) return;
    setError("");
    try {
      const created = await tenantApi<{ name: string }>(`/voice-agents/${agentId}/suite/scenarios`, {
        method: "POST",
        body: JSON.stringify({
          name: `Try it: ${callerLines[0].slice(0, 60)}`,
          persona: "A customer, as typed in Try it.",
          goal: "Get the same help as in the saved test session.",
          opening: callerLines[0],
          script: callerLines.slice(1),
          assertions: { outcome: "resolved" },
        }),
      });
      setSaved(`Saved “${created.name}” to the test suite.`);
      onScenarioCreated();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save the scenario.");
    }
  }

  const events: TimelineEvent[] = [
    ...messages.map((row, index) => ({
      id: `m-${index}`,
      at: 0,
      kind: row.role === "user" ? ("caller" as const) : ("agent" as const),
      text: row.content,
    })),
    ...(pending ? [{ id: "pending", at: 0, kind: "caller" as const, text: pending }] : []),
    ...(pending ? [{ id: "thinking", at: 0, kind: "system" as const, text: "Thinking…" }] : []),
  ];

  const tabs: { key: TryItTab; label: string; show: boolean }[] = [
    { key: "call", label: "Call", show: showVoice },
    { key: "chat", label: "Chat", show: showChat },
    { key: "suite", label: "Suite", show: true },
  ];

  return (
    <aside data-cy="studio-try-it" aria-label="Try it" className="bg-card flex min-h-0 flex-col rounded-xl border">
      <header className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <h2 className="text-sm font-semibold">Try it</h2>
        <div role="tablist" aria-label="Try it mode" className="flex gap-1">
          {tabs
            .filter((item) => item.show)
            .map((item) => (
              <Button
                key={item.key}
                role="tab"
                aria-selected={tab === item.key}
                data-cy={`try-it-${item.key}`}
                size="sm"
                variant={tab === item.key ? "default" : "ghost"}
                onClick={() => setTab(item.key)}
              >
                {item.label}
              </Button>
            ))}
        </div>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {error ? (
          <p role="alert" className="text-critical text-sm">
            {error}
          </p>
        ) : null}
        {tab === "call" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-muted-foreground text-sm">Talk to the draft in your browser.</p>
              <Badge variant="secondary">Included</Badge>
            </div>
            {!session ? (
              <Button data-cy="try-it-start-call" disabled={!loaded || busy} onClick={() => void startCall()}>
                Start test call
              </Button>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-muted-foreground text-xs">Room {session.room_name}</p>
                  <Button variant="outline" size="sm" onClick={() => void endCall()}>
                    End test call
                  </Button>
                </div>
                <VoiceAgentSession url={session.livekit_url} token={session.token} onDisconnected={() => void endCall()} />
              </div>
            )}
            <p className="text-muted-foreground text-xs">Handoffs create Simulation offers on the desk. Uses 0 credits.</p>
          </div>
        ) : null}
        {tab === "chat" ? (
          <div className="space-y-3">
            {greeting && events.length === 0 ? (
              <p data-cy="try-it-greeting" className="bg-card max-w-[85%] rounded-xl border px-3 py-2 text-sm">
                {greeting}
              </p>
            ) : null}
            <Timeline
              events={events}
              pop={null}
              startedAt={null}
              title="Test chat"
              dataCy="try-it-timeline"
              className="bg-muted/20 flex max-h-96 min-h-40 flex-col rounded-lg border"
              emptyText="Type as a customer would. The agent answers from your current draft, without publishing."
              footer={null}
            />
            <Textarea
              data-cy="try-it-input"
              rows={2}
              disabled={!loaded}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  if (loaded) void send();
                }
              }}
              placeholder="Type a customer message… (Enter to send, Shift+Enter for a new line)"
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={!loaded || busy} onClick={() => void send()}>
                Send
              </Button>
              <Button
                size="sm"
                variant="outline"
                data-cy="try-it-save-scenario"
                disabled={!messages.some((row) => row.role === "user")}
                onClick={() => void saveAsScenario()}
              >
                Save as scenario
              </Button>
              {messages.length ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setThread(null);
                    setMessages([]);
                    setSaved("");
                  }}
                >
                  New chat
                </Button>
              ) : null}
            </div>
            {saved ? <p className="text-verified text-xs">{saved}</p> : null}
          </div>
        ) : null}
        <div className={cn(tab === "suite" ? "block" : "hidden")}>
          <SuitePanel agentId={agentId} loaded={loaded} studio={studio} ensureDraft={ensureDraft} refreshKey={suiteVersion} />
        </div>
      </div>
    </aside>
  );
}
