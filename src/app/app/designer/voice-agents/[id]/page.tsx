"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  configFromApi,
  configToApi,
  DEFAULT_FORM_STATE,
  VoiceAgentConfigForm,
  type VoiceAgentConfigFormState,
} from "@/components/voice-agent-config-form";
import { ApiError, tenantApi } from "@/lib/api";

const DeskRoom = dynamic(
  () => import("@/components/desk-room").then((mod) => mod.DeskRoom),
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
type Version = { id: string; config?: Record<string, unknown> };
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
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState<StartSession | null>(null);
  const [debug, setDebug] = useState<string[]>([]);
  const [credits, setCredits] = useState<Credits | null>(null);
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [chatThread, setChatThread] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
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
        if (row.latest_config) {
          setForm(configFromApi(row.latest_config));
        }
        if (row.latest_version_id) {
          setDraftVersionId(row.latest_version_id);
        }
      })
      .catch(() => setError("Could not load this voice agent."));
    loadCredits();
  }, [params.id, loadCredits]);

  useEffect(() => {
    if (!agent) {
      setChecklist(null);
      return;
    }
    tenantApi<Checklist>(`/voice-agents/${params.id}/publish-checklist`, {
      method: "POST",
      body: JSON.stringify({ config: apiConfig }),
    })
      .then(setChecklist)
      .catch(() => setChecklist(null));
  }, [apiConfig, agent, params.id]);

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

  async function saveDraft(): Promise<string | null> {
    setError("");
    try {
      const version = await tenantApi<Version>(`/voice-agents/${params.id}/versions`, {
        method: "POST",
        body: JSON.stringify({ config: apiConfig }),
      });
      setDraftVersionId(version.id);
      setToast("Draft version saved.");
      pushDebug(`Saved draft version ${version.id}`);
      return version.id;
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save this version.");
      return null;
    }
  }

  async function publish() {
    if (checklist && !checklist.ready) {
      setError("Finish the publish checklist before publishing.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const versionId = draftVersionId ?? (await saveDraft());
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
          message: chatInput,
          thread_id: chatThread,
          version_id: versionId,
        }),
      });
      setChatThread(result.thread_id);
      setChatMessages(result.messages);
      setChatInput("");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Chat test failed.");
    } finally {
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

  return (
    <main className="space-y-6">
      <PageHeader
        title={agent?.name ?? "Voice agent"}
        description="Configure the agent, then use Simulation: included Kora tests or credit-gated Cloud graded runs."
        actions={agent ? <Badge variant="outline">{agent.status}</Badge> : null}
      />

      <div className="flex gap-2 border-b pb-2">
        <Button
          size="sm"
          variant={tab === "configure" ? "default" : "ghost"}
          onClick={() => setTab("configure")}
        >
          Configure
        </Button>
        <Button
          size="sm"
          variant={tab === "simulation" ? "default" : "ghost"}
          onClick={() => setTab("simulation")}
        >
          Simulation
        </Button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {tab === "configure" ? (
        <div className="space-y-4">
          <VoiceAgentConfigForm
            value={form}
            onChange={setForm}
            contactCentreId={agent?.contact_centre_id}
            refineInstruction={refineInstruction}
            onRefineInstructionChange={setRefineInstruction}
            onImprovePrompt={() => void improvePrompt()}
            busy={busy}
          />
          {checklist ? (
            <div className="rounded-lg border p-3 text-sm">
              <p className="mb-2 font-medium">Publish checklist</p>
              <ul className="space-y-1">
                {checklist.required.map((item) => (
                  <li
                    key={item.key}
                    className={item.ok ? "text-muted-foreground" : "text-red-600"}
                  >
                    {item.ok ? "✓" : "○"} {item.label}
                  </li>
                ))}
                {checklist.warnings.map((item) => (
                  <li
                    key={item.key}
                    className={item.ok ? "text-muted-foreground" : "text-amber-700"}
                  >
                    {item.ok ? "✓" : "·"} {item.label}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} variant="outline" onClick={() => void saveDraft()}>
              Save draft
            </Button>
            <Button
              disabled={busy || Boolean(checklist && !checklist.ready)}
              onClick={() => void publish()}
            >
              Save and publish
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-lg border p-4">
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
                    <Button variant="outline" onClick={() => void endTestCall()}>
                      End test call
                    </Button>
                  )}
                  {session ? (
                    <div className="rounded-lg border p-3">
                      <p className="text-muted-foreground mb-2 text-xs">Room {session.room_name}</p>
                      <DeskRoom
                        url={session.livekit_url}
                        token={session.token}
                        onDisconnected={() => void endTestCall()}
                      />
                    </div>
                  ) : null}
                </div>
              ) : showChat ? (
                <div className="space-y-3">
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded border p-2 text-sm">
                    {chatMessages.length === 0 ? (
                      <p className="text-muted-foreground">
                        Start a chat test against the draft config.
                      </p>
                    ) : (
                      chatMessages.map((row, index) => (
                        <p key={`${row.role}-${index}`}>
                          <span className="font-medium">{row.role}: </span>
                          {row.content}
                        </p>
                      ))
                    )}
                  </div>
                  <Textarea
                    rows={2}
                    value={chatInput}
                    onChange={(event) => setChatInput(event.target.value)}
                    placeholder="Type a customer message…"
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
                Events appear here when you start a call.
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
      )}

      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
