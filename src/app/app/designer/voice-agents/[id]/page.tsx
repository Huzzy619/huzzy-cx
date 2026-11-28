"use client";

import { AlertTriangle } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { MockToolsNotice } from "@/components/activation/mock-tools-notice";
import { SaveState } from "@/components/console/save-state";
import { PageHeader } from "@/components/page-header";
import { configFromApi, configToApi, DEFAULT_FORM_STATE, type VoiceAgentConfigFormState } from "@/components/studio/config-model";
import { PerformanceView } from "@/components/studio/performance-view";
import { PublishDialog, type Checklist } from "@/components/studio/publish-dialog";
import { AdvancedSection } from "@/components/studio/sections/advanced";
import { CoreSection } from "@/components/studio/sections/core";
import { RecordingSection } from "@/components/studio/sections/recording";
import { useStudioData } from "@/components/studio/sections/shared";
import { SpeechSection } from "@/components/studio/sections/speech";
import { SubAgentsSection } from "@/components/studio/sections/sub-agents";
import { ToolsSection } from "@/components/studio/sections/tools";
import { StudioRail, type SectionState, type StudioSection } from "@/components/studio/studio-rail";
import { TryItPanel } from "@/components/studio/try-it-panel";
import { useAutosave } from "@/components/studio/use-autosave";
import { VersionsView } from "@/components/studio/versions-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError, tenantApi } from "@/lib/api";
import { humanize } from "@/lib/format";
import { gateReasons, type GateReason, type LintItem, type StudioState } from "@/lib/studio";

type Agent = {
  id: string;
  name: string;
  status: string;
  active_version_id: string | null;
  contact_centre_id?: string | null;
  latest_version_id?: string | null;
  latest_config?: Record<string, unknown> | null;
};

function draftBadge(state: StudioState | null) {
  if (!state) return null;
  if (!state.live) return state.draft ? "Draft · not published yet" : "Not saved yet";
  if (!state.draft || state.changes_ahead === 0) return `Live · v${state.live.version}`;
  const n = state.changes_ahead;
  return `Draft · ${n} change${n === 1 ? "" : "s"} ahead of v${state.live.version}`;
}

function LintList({ items }: { items: LintItem[] }) {
  if (!items.length) return null;
  return (
    <ul data-cy="studio-lint" aria-label="Lint warnings" className="border-degraded/40 bg-degraded-bg space-y-1 rounded-lg border p-3 text-sm">
      {items.map((item) => (
        <li key={item.key} data-cy="lint-item" data-key={item.key} className="text-degraded flex items-start gap-2">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden />
          <span>{item.message}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Agent Studio (S30 · SPACE-60, STUDIO-10–14, 40–42, 50): section rail, one section at a time, and a
 * persistent Try it panel. The draft autosaves (INT-43); the top bar shows how far it is ahead of live.
 */
export default function VoiceAgentStudioPage() {
  const params = useParams<{ id: string }>();
  const agentId = params.id;
  const [agent, setAgent] = useState<Agent | null>(null);
  const [form, setForm] = useState<VoiceAgentConfigFormState>(DEFAULT_FORM_STATE);
  const [initial, setInitial] = useState<{ serialized: string | null; state: StudioState | null }>({ serialized: null, state: null });
  const [loadError, setLoadError] = useState("");
  const [section, setSection] = useState<StudioSection>("core");
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState("");
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [checklistLoading, setChecklistLoading] = useState(true);
  const [checklistError, setChecklistError] = useState("");
  const [checklistRetry, setChecklistRetry] = useState(0);
  // ?try=1 (ACT-02): arrive on the Try it chat, as the activation fast path promises.
  const [tryIt, setTryIt] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("try")) setTryIt(true);
  }, []);
  const [lint, setLint] = useState<LintItem[]>([]);
  const [publishOpen, setPublishOpen] = useState(false);
  const [serverReasons, setServerReasons] = useState<GateReason[]>([]);
  const [suiteVersion, setSuiteVersion] = useState(0);

  const apiConfig = useMemo(() => configToApi(form), [form]);
  const data = useStudioData(agent?.contact_centre_id);
  const autosave = useAutosave({ agentId, config: apiConfig, initial, enabled: Boolean(agent) });
  const studio = autosave.state;

  const load = useCallback(async () => {
    // A superseded load must not overwrite edits made after a newer one.
    const [row, state] = await Promise.all([
      tenantApi<Agent>(`/voice-agents/${agentId}`),
      tenantApi<StudioState>(`/voice-agents/${agentId}/draft`),
    ]);
    return { row, state };
  }, [agentId]);

  useEffect(() => {
    let cancelled = false;
    load()
      .then(({ row, state }) => {
        if (cancelled) return;
        const loadedForm = configFromApi(row.latest_config);
        setAgent(row);
        setForm(loadedForm);
        setInitial({ serialized: row.latest_config ? JSON.stringify(configToApi(loadedForm)) : null, state });
      })
      .catch(() => !cancelled && setLoadError("Could not load this voice agent."));
    return () => {
      cancelled = true;
    };
  }, [load]);

  // Publish checklist and lint follow the form (debounced).
  useEffect(() => {
    if (!agent) return;
    let cancelled = false;
    setChecklistLoading(true);
    setChecklistError("");
    const timer = window.setTimeout(() => {
      tenantApi<Checklist>(`/voice-agents/${agentId}/publish-checklist`, { method: "POST", body: JSON.stringify({ config: apiConfig }) })
        .then((result) => !cancelled && setChecklist(result))
        .catch((caught) => !cancelled && setChecklistError(caught instanceof ApiError ? caught.message : "Could not check the publish requirements."))
        .finally(() => !cancelled && setChecklistLoading(false));
      tenantApi<{ items: LintItem[] }>(`/voice-agents/${agentId}/lint`, { method: "POST", body: JSON.stringify({ config: apiConfig }) })
        .then((result) => !cancelled && setLint(result.items))
        .catch(() => undefined);
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [apiConfig, agent, agentId, checklistRetry, suiteVersion]);

  const ensureDraft = useCallback(async () => {
    const state = await autosave.flush();
    if (!state) {
      setError(autosave.message || "Save the draft before testing.");
      return null;
    }
    return state.draft?.id ?? state.live?.id ?? null;
  }, [autosave]);

  async function saveNow() {
    const state = await autosave.flush();
    if (state) setToast(state.draft ? `Draft v${state.draft.version} saved.` : "Saved — no changes from live.");
  }

  async function improvePrompt() {
    if (!refineInstruction.trim()) return;
    setBusy(true);
    setError("");
    try {
      const result = await tenantApi<{ system_prompt: string; message: string }>(`/voice-agents/${agentId}/refine-prompt`, {
        method: "POST",
        body: JSON.stringify({ current_prompt: form.system_prompt, instruction: refineInstruction }),
      });
      setForm((prev) => ({ ...prev, system_prompt: result.system_prompt }));
      setToast(result.message || "Prompt suggestion applied to the draft.");
      setRefineInstruction("");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not refine prompt.");
    } finally {
      setBusy(false);
    }
  }

  async function openPublish() {
    setServerReasons([]);
    await autosave.flush();
    setPublishOpen(true);
  }

  async function publish(acknowledgement: string) {
    setBusy(true);
    setError("");
    try {
      const state = await autosave.flush();
      const versionId = state?.draft?.id;
      if (!versionId) {
        setError(state ? "There are no unpublished changes." : autosave.message || "Could not save the draft.");
        return;
      }
      await tenantApi(`/voice-agents/${agentId}/publish?version_id=${versionId}&acknowledgement=${encodeURIComponent(acknowledgement)}`, { method: "POST" });
      const { row, state: next } = await load();
      setAgent(row);
      autosave.setState(next);
      setToast("Version published.");
    } catch (caught) {
      const reasons = caught instanceof ApiError ? gateReasons(caught.body) : [];
      if (reasons.length) {
        setServerReasons(reasons);
        setPublishOpen(true);
      } else {
        setError(caught instanceof ApiError ? caught.message : "Could not publish this version.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function afterRollback() {
    const { row, state } = await load();
    setAgent(row);
    autosave.setState(state);
    setSuiteVersion((value) => value + 1);
  }

  const patch = (partial: Partial<VoiceAgentConfigFormState>) => setForm((prev) => ({ ...prev, ...partial }));
  const common = { value: form, patch, data };
  const coreLint = lint.filter((item) => item.section === "core");
  const toolsLint = lint.filter((item) => item.section === "tools");
  const missing = new Set(checklist?.required.filter((item) => !item.ok).map((item) => item.key) ?? []);
  const states: Partial<Record<StudioSection, SectionState>> = {
    core: missing.has("greeting") || missing.has("system_prompt") || missing.has("name") ? "error" : coreLint.length ? "warning" : "complete",
    tools: missing.has("integration_tools") ? "error" : toolsLint.length ? "warning" : form.tools.length ? "complete" : "empty",
    recording: missing.has("recording_disclosure") ? "error" : form.recording_required ? "complete" : "empty",
    speech: "complete",
    subagents: form.sub_agents.length ? "complete" : "empty",
  };
  const badge = draftBadge(studio);
  const loaded = Boolean(agent);

  const content = !agent ? (
    loadError ? null : (
      <p role="status" data-cy="voice-agent-loading" className="text-muted-foreground text-sm">
        Loading this agent…
      </p>
    )
  ) : section === "core" ? (
    <CoreSection
      {...common}
      refineInstruction={refineInstruction}
      onRefineInstructionChange={setRefineInstruction}
      onImprovePrompt={() => void improvePrompt()}
      busy={busy}
      lint={<LintList items={coreLint} />}
    />
  ) : section === "tools" ? (
    <ToolsSection {...common} lint={<LintList items={toolsLint} />} />
  ) : section === "recording" ? (
    <RecordingSection {...common} />
  ) : section === "speech" ? (
    <SpeechSection {...common} />
  ) : section === "subagents" ? (
    <SubAgentsSection {...common} />
  ) : section === "advanced" ? (
    <AdvancedSection {...common} />
  ) : section === "performance" ? (
    <PerformanceView agentId={agentId} onScenarioCreated={() => setSuiteVersion((value) => value + 1)} />
  ) : (
    <VersionsView agentId={agentId} onRolledBack={() => void afterRollback()} />
  );

  return (
    <main className="space-y-4">
      <PageHeader
        title={agent?.name ?? "Voice agent"}
        eyebrow="Build & manage"
        description="Edit a section and try it side by side. Changes save automatically to the draft."
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {agent ? <Badge variant="outline">{humanize(agent.status)}</Badge> : null}
            {badge ? (
              <Badge data-cy="studio-draft-badge" variant="secondary">
                {badge}
              </Badge>
            ) : null}
            {agent ? <SaveState status={autosave.status} message={autosave.message} onRetry={autosave.status === "conflict" ? () => window.location.reload() : () => void autosave.retry()} /> : null}
            <Button data-cy="voice-agent-save-draft" size="sm" variant="outline" disabled={!loaded || autosave.status === "saving"} onClick={() => void saveNow()}>
              Save draft
            </Button>
            <Button size="sm" variant="outline" disabled={!loaded} onClick={() => setSection("versions")}>
              Diff
            </Button>
            <Button
              data-cy="voice-agent-publish"
              size="sm"
              variant="brand"
              disabled={!loaded || busy || checklistLoading || !checklist?.ready}
              onClick={() => void openPublish()}
            >
              Publish
            </Button>
          </div>
        }
      />

      {loadError ? <p role="alert" className="text-critical text-sm">{loadError}</p> : null}
      {error ? <p role="alert" className="text-critical text-sm">{error}</p> : null}
      {checklistError ? (
        <p role="alert" className="text-critical text-sm">
          {checklistError}{" "}
          <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setChecklistRetry((value) => value + 1)}>
            Retry checklist
          </Button>
        </p>
      ) : null}
      <MockToolsNotice agentId={agentId} onChange={() => setChecklistRetry((current) => current + 1)} />

      {checklist && !checklist.ready ? (
        <p data-cy="studio-checklist" className="text-muted-foreground text-sm">
          Before publishing: {checklist.required.filter((item) => !item.ok).map((item) => item.label).join(", ")}.
        </p>
      ) : null}

      <div data-cy="studio-workspace" className="grid gap-4 lg:grid-cols-[176px_minmax(0,1fr)_minmax(320px,380px)]">
        <StudioRail active={section} onSelect={setSection} states={states} />
        <section data-cy="studio-section" aria-label="Section" className="min-w-0 space-y-4">
          {content}
        </section>
        <div data-cy="try-it-panel" data-open={tryIt ? "true" : "false"} className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start">
          <TryItPanel
            key={tryIt ? "try" : "default"}
            initialTab={tryIt ? "chat" : undefined}
            greeting={form.greeting}
            agentId={agentId}
            loaded={loaded}
            mode={form.mode}
            ensureDraft={ensureDraft}
            studio={studio}
            suiteVersion={suiteVersion}
            onScenarioCreated={() => setSuiteVersion((value) => value + 1)}
          />
        </div>
      </div>

      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
      <PublishDialog
        open={publishOpen}
        agentId={agentId}
        agentName={agent?.name ?? "this voice agent"}
        checklist={checklist}
        checklistLoading={checklistLoading}
        busy={busy}
        serverReasons={serverReasons}
        onConfirm={(ack) => void publish(ack)}
        onClose={() => setPublishOpen(false)}
      />
    </main>
  );
}
