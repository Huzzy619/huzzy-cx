"use client";

import { formatTime, humanize } from "@/lib/format";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Check, Circle } from "lucide-react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { MockToolsNotice } from "@/components/activation/mock-tools-notice";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  configFromApi,
  configToApi,
  DEFAULT_FORM_STATE,
  VoiceAgentConfigForm,
  type VoiceAgentConfigFormState,
} from "@/components/voice-agent-config-form";
import { ApiError, tenantApi } from "@/lib/api";

const VoiceAgentSession = dynamic(
  () => import("@/components/voice-agent-session").then((mod) => mod.VoiceAgentSession),
  { ssr: false },
);

type Agent = {
  id: string;
  name: string;
  status: string;
  active_version_id: string | null;
  contact_centre_id?: string | null;
  latest_version_id?: string | null;
  latest_config?: Record<string, unknown> | null;
};
type Version = { id: string; version: number; config?: Record<string, unknown> };
type StartSession = {
  token: string;
  room_name: string;
  livekit_url: string;
  voice_agent_version_id: string;
  provider_call_id: string;
};
type Checklist = {
  ready: boolean;
  required: { key: string; ok: boolean; label: string }[];
  warnings: { key: string; ok: boolean; label: string }[];
};
export default function VoiceAgentDetailPage() {
  const params = useParams<{ id: string }>();
  const [tab, setTab] = useState<"configure" | "simulation">("configure");
  const [simMode, setSimMode] = useState<"voice" | "chat">("voice");
  const [agent, setAgent] = useState<Agent | null>(null);
  const [form, setForm] = useState<VoiceAgentConfigFormState>(DEFAULT_FORM_STATE);
  const [draftVersionId, setDraftVersionId] = useState<string | null>(null);
  const [savedConfig, setSavedConfig] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [session, setSession] = useState<StartSession | null>(null);
  const [debug, setDebug] = useState<string[]>([]);
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [checklistLoading, setChecklistLoading] = useState(true);
  const [checklistError, setChecklistError] = useState("");
  const [checklistRetry, setChecklistRetry] = useState(0);
  const [chatThread, setChatThread] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatPending, setChatPending] = useState("");
  const [chatMessages, setChatMessages] = useState<{ role: string; content: string }[]>([]);
  const [refineInstruction, setRefineInstruction] = useState("");

  // ?try=1 (ACT-02): open straight on the Try it panel, in chat when the agent allows it.
  const [tryIt, setTryIt] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("try")) {
      setTryIt(true);
      setTab("simulation");
    }
  }, []);

  const apiConfig = useMemo(() => configToApi(form), [form]);
  const agentMode = form.mode;
  const showVoice = agentMode === "voice" || agentMode === "both";
  const showChat = agentMode === "text" || agentMode === "both";

  useEffect(() => {
    // A superseded load must not overwrite edits made after a newer one.
    let cancelled = false;
    tenantApi<Agent>(`/voice-agents/${params.id}`)
      .then((row) => {
        if (cancelled) return;
        setAgent(row);
        const loadedForm = configFromApi(row.latest_config);
        setForm(loadedForm);
        setSavedConfig(
          row.latest_config ? JSON.stringify(configToApi(loadedForm)) : null,
        );
        setDraftVersionId(row.latest_version_id ?? null);
        if (loadedForm.mode === "text" || loadedForm.mode === "both") setSimMode("chat");
      })
      .catch(() => {
        if (!cancelled) setError("Could not load this voice agent.");
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  useEffect(() => {
    let cancelled = false;
    if (!agent) {
      setChecklist(null);
      setChecklistLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setChecklist(null);
    setChecklistError("");
    setChecklistLoading(true);
    tenantApi<Checklist>(`/voice-agents/${params.id}/publish-checklist`, {
      method: "POST",
      body: JSON.stringify({ config: apiConfig }),
    })
      .then((result) => {
        if (!cancelled) setChecklist(result);
      })
      .catch((caught) => {
        if (!cancelled) {
          setChecklistError(
            caught instanceof ApiError
              ? caught.message
              : "Could not check the publish requirements.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setChecklistLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [apiConfig, agent, params.id, checklistRetry]);

  function pushDebug(line: string) {
    setDebug((rows) => [`${formatTime(new Date())} · ${line}`, ...rows].slice(0, 20));
  }

  async function improvePrompt() {
    if (!refineInstruction.trim()) return;
    setBusy(true);
    setError("");
    try {
      const result = await tenantApi<{ system_prompt: string; message: string }>(
        `/voice-agents/${params.id}/refine-prompt`,
        {
          method: "POST",
          body: JSON.stringify({
            current_prompt: form.system_prompt,
            instruction: refineInstruction,
          }),
        },
      );
      setForm((prev) => ({ ...prev, system_prompt: result.system_prompt }));
      setToast(result.message || "Prompt suggestion applied to the draft editor.");
      setRefineInstruction("");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not refine prompt.");
    } finally {
      setBusy(false);
    }
  }

  async function exportScenarios() {
    setBusy(true);
    try {
      const result = await tenantApi<{ yaml: string }>(
        `/voice-agents/${params.id}/scenarios/export`,
      );
      const blob = new Blob([result.yaml], { type: "application/x-yaml" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "scenarios.yaml";
      anchor.click();
      URL.revokeObjectURL(url);
      setToast("Downloaded scenarios.yaml. Run it with lk agent simulate.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  async function persistDraft(): Promise<Version | null> {
    setError("");
    try {
      const version = await tenantApi<Version>(`/voice-agents/${params.id}/versions`, {
        method: "POST",
        body: JSON.stringify({ config: apiConfig }),
      });
      setDraftVersionId(version.id);
      setSavedConfig(JSON.stringify(apiConfig));
      setToast(`Draft version ${version.version} saved.`);
      pushDebug(`Saved draft version ${version.version} (${version.id})`);
      return version;
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save this version.");
      return null;
    }
  }

  async function saveDraft(): Promise<string | null> {
    if (savingDraft) return null;
    setSavingDraft(true);
    try {
      return (await persistDraft())?.id ?? null;
    } finally {
      setSavingDraft(false);
    }
  }

  async function publish() {
    if (checklistLoading || !checklist) {
      setError("Publish requirements must be verified before publishing.");
      return;
    }
    if (!checklist.ready) {
      setError("Finish the publish checklist before publishing.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const versionId =
        draftVersionId && savedConfig === JSON.stringify(apiConfig)
          ? draftVersionId
          : await saveDraft();
      if (!versionId) return;
      await tenantApi(`/voice-agents/${params.id}/publish?version_id=${versionId}`, {
        method: "POST",
      });
      setAgent(await tenantApi<Agent>(`/voice-agents/${params.id}`));
      setToast("Version published.");
      pushDebug(`Published version ${versionId}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not publish this version.");
    } finally {
      setBusy(false);
    }
  }

  async function startTestCall() {
    setBusy(true);
    setError("");
    try {
      let versionId = draftVersionId;
      if (!versionId) {
        versionId = await saveDraft();
        if (!versionId) return;
      }
      pushDebug("Starting included Kora test call…");
      const result = await tenantApi<StartSession>(
        `/voice-agents/${params.id}/start-session`,
        {
          method: "POST",
          body: JSON.stringify({ version_id: versionId }),
        },
      );
      setSession(result);
      pushDebug(`Joined room ${result.room_name} (0 credits)`);
      setToast("Test call started. Allow the microphone when prompted.");
    } catch (caught) {
      const message =
        caught instanceof ApiError ? caught.message : "Could not start the test call.";
      setError(message);
      pushDebug(`Error: ${message}`);
    } finally {
      setBusy(false);
    }
  }

  async function endTestCall() {
    const current = session;
    setSession(null);
    pushDebug("Test call ended");
    if (!current?.provider_call_id) return;
    try {
      await tenantApi(`/voice-agents/${params.id}/end-session`, {
        method: "POST",
        body: JSON.stringify({
          provider_call_id: current.provider_call_id,
          reason: "designer_ended",
        }),
      });
    } catch {
      // Worker may already have closed the room.
    }
  }

  async function sendChat() {
    if (!chatInput.trim()) return;
    setBusy(true);
    setError("");
    const sent = chatInput.trim();
    setChatPending(sent);
    setChatInput("");
    try {
      let versionId = draftVersionId;
      if (!versionId) {
        versionId = await saveDraft();
        if (!versionId) return;
      }
      const result = await tenantApi<{
        thread_id: string;
        reply: string;
        messages: { role: string; content: string }[];
      }>(`/voice-agents/${params.id}/test-chat`, {
        method: "POST",
        body: JSON.stringify({
          message: sent,
          thread_id: chatThread,
          version_id: versionId,
        }),
      });
      setChatThread(result.thread_id);
      setChatMessages(result.messages);
      pushDebug("Chat turn answered by the model");
    } catch (caught) {
      setChatInput(sent);
      setError(caught instanceof ApiError ? caught.message : "Chat test failed.");
    } finally {
      setChatPending("");
      setBusy(false);
    }
  }

  const pendingRequired = checklist?.required.filter((item) => !item.ok) ?? [];

  return (
    <main className="space-y-6">
      <PageHeader
        title={agent?.name ?? "Voice agent"}
        eyebrow="Build & manage"
        description="Configure the agent, then try it with browser and chat tests in Simulation."
        actions={
          agent ? (
            <div className="flex flex-col items-end gap-1">
              <Badge variant="outline">{humanize(agent.status)}</Badge>
              <span className="text-muted-foreground max-w-64 break-all text-right text-xs">
                {draftVersionId ? `Version ID: ${draftVersionId}` : "No version saved yet"}
              </span>
            </div>
          ) : null
        }
      />

      {checklist && !checklist.ready ? (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">What&apos;s next before publish</p>
              <p className="text-muted-foreground text-sm">
                Complete the remaining checks, then save and publish from Configure.
              </p>
            </div>
            {checklistError ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setChecklistRetry((current) => current + 1)}
              >
                Retry checklist
              </Button>
            ) : null}
          </div>
          <ul className="mt-3 space-y-1.5 text-sm">
            {checklist.required.map((item) => (
              <li key={item.key} className="flex items-center gap-2">
                {item.ok ? (
                  <Check size={14} className="text-verified" />
                ) : (
                  <Circle size={14} className="text-critical" />
                )}
                <span className={item.ok ? "text-muted-foreground" : "text-foreground"}>
                  {item.label}
                </span>
              </li>
            ))}
            {checklist.warnings.map((item) => (
              <li key={item.key} className="text-muted-foreground flex items-center gap-2">
                <Circle size={14} className={item.ok ? "text-muted-foreground" : "text-degraded"} />
                {item.label}
              </li>
            ))}
          </ul>
          {pendingRequired.length ? (
            <p className="text-muted-foreground mt-2 text-xs">
              {pendingRequired.length} required item{pendingRequired.length === 1 ? "" : "s"} left
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? <p role="alert" className="text-sm text-critical">{error}</p> : null}

      <MockToolsNotice agentId={params.id} onChange={() => setChecklistRetry((current) => current + 1)} />

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as "configure" | "simulation")}
      >
        <TabsList variant="line">
          <TabsTrigger value="configure">Configure</TabsTrigger>
          <TabsTrigger value="simulation">Simulation</TabsTrigger>
        </TabsList>

        <TabsContent value="configure" className="space-y-4 pt-4">
          {/* No form until the saved settings are here: it would show defaults that
              the load then overwrites, and saving them would replace the agent's own. */}
          {agent ? (
            <VoiceAgentConfigForm
              value={form}
              onChange={setForm}
              contactCentreId={agent.contact_centre_id}
              refineInstruction={refineInstruction}
              onRefineInstructionChange={setRefineInstruction}
              onImprovePrompt={() => void improvePrompt()}
              busy={busy}
            />
          ) : error ? null : (
            <p role="status" data-cy="voice-agent-loading" className="text-muted-foreground text-sm">
              Loading this agent…
            </p>
          )}
          {checklistLoading ? (
            <p className="text-muted-foreground text-sm">Checking publish requirements…</p>
          ) : null}
          {checklistError ? (
            <p role="alert" className="text-sm text-critical">
              {checklistError}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              data-cy="voice-agent-save-draft"
              disabled={!agent || busy || savingDraft}
              variant="outline"
              onClick={() => void saveDraft()}
            >
              {savingDraft ? "Saving…" : "Save draft"}
            </Button>
            <Button
              data-cy="voice-agent-publish"
              variant="brand"
              disabled={
                !agent || busy || savingDraft || checklistLoading || !checklist || !checklist.ready
              }
              onClick={() => setConfirmPublish(true)}
            >
              Save and publish
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="simulation" className="space-y-6 pt-4">
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <div
              className={
                session && simMode === "voice"
                  ? "space-y-3 rounded-lg border p-4 lg:col-span-2"
                  : "space-y-3 rounded-lg border p-4"
              }
            >
              <div className="flex items-center justify-between gap-2" data-cy="try-it-panel" data-open={tryIt ? "true" : "false"}>
                <h2 className="font-medium">Try it</h2>
                <Badge variant="secondary">Included</Badge>
              </div>
              <p className="text-muted-foreground text-sm">
                Talk to your draft agent in the browser, or chat in text. Handoffs create Simulation
                offers on the desk. Uses 0 credits.
              </p>
              <div className="flex gap-2">
                {showVoice ? (
                  <Button
                    size="sm"
                    variant={simMode === "voice" ? "default" : "outline"}
                    onClick={() => setSimMode("voice")}
                  >
                    Voice
                  </Button>
                ) : null}
                {showChat ? (
                  <Button
                    size="sm"
                    variant={simMode === "chat" ? "default" : "outline"}
                    onClick={() => setSimMode("chat")}
                  >
                    Chat
                  </Button>
                ) : null}
              </div>
              {simMode === "voice" && showVoice ? (
                <div className="space-y-3">
                  {!session ? (
                    <Button disabled={!agent || busy} onClick={() => void startTestCall()}>
                      Start test call
                    </Button>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-muted-foreground text-xs">Room {session.room_name}</p>
                      <Button variant="outline" size="sm" onClick={() => void endTestCall()}>
                        End test call
                      </Button>
                    </div>
                  )}
                  {session ? (
                    <VoiceAgentSession
                      url={session.livekit_url}
                      token={session.token}
                      onDisconnected={() => void endTestCall()}
                    />
                  ) : null}
                </div>
              ) : showChat ? (
                <div className="space-y-3">
                  <div className="bg-muted/30 max-h-72 min-h-32 space-y-2 overflow-y-auto rounded-lg border p-3 text-sm" aria-live="polite">
                    {chatMessages.length === 0 && !chatPending ? (
                      <>
                        {form.greeting ? (
                          <div className="flex justify-start" data-cy="try-it-greeting">
                            <p className="bg-card max-w-[85%] rounded-xl border px-3 py-2">{form.greeting}</p>
                          </div>
                        ) : null}
                        <p className="text-muted-foreground">
                          Type as a customer would. The agent answers using your current draft, without saving or publishing.
                        </p>
                      </>
                    ) : null}
                    {[...chatMessages, ...(chatPending ? [{ role: "user", content: chatPending }] : [])].map((row, index) => (
                      <div key={`${row.role}-${index}`} className={row.role === "user" ? "flex justify-end" : "flex justify-start"}>
                        <p className={`max-w-[85%] rounded-xl px-3 py-2 ${row.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border"}`}>
                          {row.content}
                        </p>
                      </div>
                    ))}
                    {chatPending ? (
                      <div className="flex justify-start">
                        <p className="bg-card text-muted-foreground rounded-xl border px-3 py-2">Thinking…</p>
                      </div>
                    ) : null}
                  </div>
                  <Textarea
                    rows={2}
                    data-cy="try-it-input"
                    autoFocus={tryIt}
                    disabled={!agent}
                    value={chatInput}
                    onChange={(event) => setChatInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        if (agent && !busy) void sendChat();
                      }
                    }}
                    placeholder="Type a customer message… (Enter to send, Shift+Enter for a new line)"
                  />
                  <Button disabled={!agent || busy} onClick={() => void sendChat()}>
                    Send
                  </Button>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  This agent mode does not enable the selected Kora test path.
                </p>
              )}
            </div>

            <div className="space-y-3 rounded-lg border p-4" data-cy="scenario-export">
              <h2 className="font-medium">Graded simulations</h2>
              <p className="text-muted-foreground text-sm">
                Download this agent&apos;s scenarios and run them from your machine or CI with LiveKit&apos;s
                simulator, which grades each conversation. It needs a LiveKit Cloud project.
              </p>
              <code className="bg-muted block rounded px-3 py-2 text-xs">
                lk agent simulate text --scenarios scenarios.yaml --agent-name kora-voice-agent
              </code>
              <Button disabled={busy} variant="outline" onClick={() => void exportScenarios()}>
                Export scenarios.yaml
              </Button>
            </div>
          </div>

          <div className="rounded-lg border p-3">
            <p className="mb-2 text-xs font-medium tracking-wide uppercase">Debug log</p>
            {debug.length === 0 ? (
              <p className="text-muted-foreground text-xs">
                Events appear here when you start a call or send a chat message.
              </p>
            ) : (
              <ul className="space-y-1 font-mono text-xs">
                {debug.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
        </TabsContent>
      </Tabs>

      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
      <ActionDialog
        open={confirmPublish}
        title={`Publish ${agent?.name ?? "this voice agent"}?`}
        description={
          draftVersionId && savedConfig === JSON.stringify(apiConfig)
            ? "This will publish the saved voice-agent version."
            : "This will save the current configuration as a new version and publish it."
        }
        consequence="New sessions will use this version. Sessions already in progress keep the version they started with."
        confirmLabel="Confirm publish"
        onConfirm={() => void publish()}
        onClose={() => setConfirmPublish(false)}
        confirmDisabled={busy || savingDraft || checklistLoading || !checklist?.ready}
      />
    </main>
  );
}
