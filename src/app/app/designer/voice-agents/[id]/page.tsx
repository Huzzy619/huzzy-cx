"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Check, Circle } from "lucide-react";

import { ActionDialog, Toast } from "@/components/action-dialog";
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
type Credits = {
  balance: number;
  message: string;
  cloud_simulations: {
    enabled: boolean;
    org_flag: boolean;
    platform_enabled: boolean;
    credits_per_text_run: number;
    credits_per_audio_run: number;
  };
};
type Checklist = {
  ready: boolean;
  required: { key: string; ok: boolean; label: string }[];
  warnings: { key: string; ok: boolean; label: string }[];
};
type ScenarioGroup = {
  id: string;
  name: string;
  scenarios: { id?: string; instructions?: string; agent_expectations?: string }[];
  is_builtin: boolean;
};
type CloudRun = {
  id: string;
  status: string;
  mode: string;
  credits_held: number;
  credits_settled: boolean;
  summary: Record<string, unknown>;
  error: string;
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
  const [credits, setCredits] = useState<Credits | null>(null);
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [checklistLoading, setChecklistLoading] = useState(true);
  const [checklistError, setChecklistError] = useState("");
  const [checklistRetry, setChecklistRetry] = useState(0);
  const [chatThread, setChatThread] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatStub, setChatStub] = useState(false);
  const [chatPending, setChatPending] = useState("");
  const [chatMessages, setChatMessages] = useState<{ role: string; content: string }[]>([]);
  const [scenarios, setScenarios] = useState<ScenarioGroup[]>([]);
  const [cloudRun, setCloudRun] = useState<CloudRun | null>(null);
  const [refineInstruction, setRefineInstruction] = useState("");

  const apiConfig = useMemo(() => configToApi(form), [form]);
  const agentMode = form.mode;
  const showVoice = agentMode === "voice" || agentMode === "both";
  const showChat = agentMode === "text" || agentMode === "both";

  const loadCredits = useCallback(() => {
    tenantApi<Credits>("/billing/credits")
      .then(setCredits)
      .catch(() => setCredits(null));
  }, []);

  useEffect(() => {
    tenantApi<Agent>(`/voice-agents/${params.id}`)
      .then((row) => {
        setAgent(row);
        const loadedForm = configFromApi(row.latest_config);
        setForm(loadedForm);
        setSavedConfig(
          row.latest_config ? JSON.stringify(configToApi(loadedForm)) : null,
        );
        setDraftVersionId(row.latest_version_id ?? null);
      })
      .catch(() => setError("Could not load this voice agent."));
    loadCredits();
  }, [params.id, loadCredits]);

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
    setDebug((rows) => [`${new Date().toLocaleTimeString()} · ${line}`, ...rows].slice(0, 20));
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
      setToast("Downloaded scenarios.yaml (Cloud CI path).");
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
      loadCredits();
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
        reply_source?: "model" | "stub";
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
      setChatStub(result.reply_source === "stub");
      pushDebug(`Chat turn answered by ${result.reply_source === "stub" ? "a canned stub (model unavailable)" : "the model"}`);
    } catch (caught) {
      setChatInput(sent);
      setError(caught instanceof ApiError ? caught.message : "Chat test failed.");
    } finally {
      setChatPending("");
      setBusy(false);
    }
  }

  async function loadScenarios() {
    try {
      const rows = await tenantApi<ScenarioGroup[]>(`/voice-agents/${params.id}/scenarios`);
      setScenarios(rows);
    } catch {
      setScenarios([]);
    }
  }

  async function runCloud() {
    setBusy(true);
    setError("");
    try {
      await loadScenarios();
      let versionId = draftVersionId;
      if (!versionId) {
        versionId = await saveDraft();
        if (!versionId) return;
      }
      const group =
        scenarios[0] ?? (await tenantApi<ScenarioGroup[]>(`/voice-agents/${params.id}/scenarios`))[0];
      const run = await tenantApi<CloudRun>(`/voice-agents/${params.id}/simulations/runs`, {
        method: "POST",
        body: JSON.stringify({
          version_id: versionId,
          scenario_group_id: group?.id,
          mode: "text",
          samples: 1,
          idempotency_key: `ui-${params.id}-${Date.now()}`,
        }),
      });
      setCloudRun(run);
      loadCredits();
      setToast(`Cloud run ${run.status} · ${run.credits_held} credits`);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not start Cloud graded simulation.",
      );
    } finally {
      setBusy(false);
    }
  }

  const cloud = credits?.cloud_simulations;
  const cloudCost = cloud?.credits_per_text_run ?? 25;
  const cloudReady = Boolean(cloud?.enabled);
  const canAfford = (credits?.balance ?? 0) >= cloudCost;

  const pendingRequired = checklist?.required.filter((item) => !item.ok) ?? [];

  return (
    <main className="space-y-6">
      <PageHeader
        title={agent?.name ?? "Voice agent"}
        eyebrow="Build & manage"
        description="Configure the agent, then use Simulation: included Kora tests or credit-gated Cloud graded runs."
        actions={
          agent ? (
            <div className="flex flex-col items-end gap-1">
              <Badge variant="outline">{agent.status}</Badge>
              <span className="text-muted-foreground max-w-64 break-all text-right text-xs">
                {draftVersionId ? `Version ID: ${draftVersionId}` : "No version saved yet"}
              </span>
            </div>
          ) : null
        }
      />

      {checklist && !checklist.ready ? (
        <div className="rounded-2xl border bg-card p-4 shadow-sm">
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
                  <Check size={14} className="text-emerald-600" />
                ) : (
                  <Circle size={14} className="text-red-600" />
                )}
                <span className={item.ok ? "text-muted-foreground" : "text-foreground"}>
                  {item.label}
                </span>
              </li>
            ))}
            {checklist.warnings.map((item) => (
              <li key={item.key} className="text-muted-foreground flex items-center gap-2">
                <Circle size={14} className={item.ok ? "text-muted-foreground" : "text-amber-600"} />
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

      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as "configure" | "simulation")}
      >
        <TabsList variant="line">
          <TabsTrigger value="configure">Configure</TabsTrigger>
          <TabsTrigger value="simulation">Simulation</TabsTrigger>
        </TabsList>

        <TabsContent value="configure" className="space-y-4 pt-4">
          <VoiceAgentConfigForm
            value={form}
            onChange={setForm}
            contactCentreId={agent?.contact_centre_id}
            refineInstruction={refineInstruction}
            onRefineInstructionChange={setRefineInstruction}
            onImprovePrompt={() => void improvePrompt()}
            busy={busy}
          />
          {checklistLoading ? (
            <p className="text-muted-foreground text-sm">Checking publish requirements…</p>
          ) : null}
          {checklistError ? (
            <p role="alert" className="text-sm text-red-600">
              {checklistError}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              data-cy="voice-agent-save-draft"
              disabled={busy || savingDraft}
              variant="outline"
              onClick={() => void saveDraft()}
            >
              {savingDraft ? "Saving…" : "Save draft"}
            </Button>
            <Button
              data-cy="voice-agent-publish"
              variant="brand"
              disabled={
                busy || savingDraft || checklistLoading || !checklist || !checklist.ready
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
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium">Kora tests</h2>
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
                    <Button disabled={busy} onClick={() => void startTestCall()}>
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
                  {chatStub ? (
                    <p role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                      The AI model didn’t answer (it may not be configured or can’t be reached), so these replies are canned placeholders and don’t reflect your prompt.
                      Ask an admin to check the model settings before relying on test results.
                    </p>
                  ) : null}
                  <div className="bg-muted/30 max-h-72 min-h-32 space-y-2 overflow-y-auto rounded-lg border p-3 text-sm" aria-live="polite">
                    {chatMessages.length === 0 && !chatPending ? (
                      <p className="text-muted-foreground">
                        Type as a customer would. The agent answers using your current draft, without saving or publishing.
                      </p>
                    ) : null}
                    {[...chatMessages, ...(chatPending ? [{ role: "user", content: chatPending }] : [])].map((row, index) => (
                      <div key={`${row.role}-${index}`} className={row.role === "user" ? "flex justify-end" : "flex justify-start"}>
                        <p className={`max-w-[85%] rounded-2xl px-3 py-2 ${row.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border"}`}>
                          {row.content}
                        </p>
                      </div>
                    ))}
                    {chatPending ? (
                      <div className="flex justify-start">
                        <p className="bg-card text-muted-foreground rounded-2xl border px-3 py-2">Thinking…</p>
                      </div>
                    ) : null}
                  </div>
                  <Textarea
                    rows={2}
                    value={chatInput}
                    onChange={(event) => setChatInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        if (!busy) void sendChat();
                      }
                    }}
                    placeholder="Type a customer message… (Enter to send, Shift+Enter for a new line)"
                  />
                  <Button disabled={busy} onClick={() => void sendChat()}>
                    Send
                  </Button>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  This agent mode does not enable the selected Kora test path.
                </p>
              )}
            </div>

            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium">Cloud graded sims</h2>
                <Badge variant="outline">{cloudCost} credits / text run</Badge>
              </div>
              <p className="text-muted-foreground text-sm">
                LiveKit Cloud runs LLM simulated callers and a judge for pass/fail across scenarios.
                Extra credits apply. Or keep using included Kora tests.
              </p>
              <p className="text-sm">
                Balance:{" "}
                <span className="font-medium tabular-nums">{credits?.balance ?? "—"}</span>
              </p>
              {!cloud?.platform_enabled ? (
                <p className="text-amber-800 text-sm">
                  Cloud graded sims are not enabled on this platform yet. Use Kora tests for now.
                </p>
              ) : !cloud?.org_flag ? (
                <p className="text-amber-800 text-sm">
                  Enable Cloud simulations for this workspace (organisation metadata) to unlock
                  graded runs.
                </p>
              ) : !canAfford ? (
                <p className="text-amber-800 text-sm">
                  Not enough credits. Top up under Billing, or use included Kora tests.
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={busy || !cloudReady || !canAfford}
                  onClick={() => void runCloud()}
                >
                  Run Cloud scenarios
                </Button>
                <Button disabled={busy} variant="outline" onClick={() => void exportScenarios()}>
                  Export scenarios.yaml
                </Button>
              </div>
              {cloudRun ? (
                <div className="rounded border p-3 text-sm">
                  <p>
                    Status: <Badge variant="outline">{cloudRun.status}</Badge> · held{" "}
                    {cloudRun.credits_held}
                    {cloudRun.credits_settled ? " (settled)" : ""}
                  </p>
                  {cloudRun.error ? <p className="text-red-600">{cloudRun.error}</p> : null}
                  <pre className="mt-2 max-h-40 overflow-auto text-xs">
                    {JSON.stringify(cloudRun.summary?.summary ?? cloudRun.summary, null, 2)}
                  </pre>
                </div>
              ) : null}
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
