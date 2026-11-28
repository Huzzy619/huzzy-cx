"use client";

import { personaAllows } from "@/lib/persona";
import { ReplayTimeline } from "@/components/replay/replay-timeline";
import { AgentResponse, QualityScorecard, ReviewerNotes } from "@/components/quality/quality-review-panel";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { ToolCard, type ToolCardItem } from "@/components/tool-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";
import { formatDateTime, formatDuration, humanize } from "@/lib/format";
import { CHANNEL_LABEL } from "@/lib/interactions";
import { isScored, type Evaluation } from "@/lib/qa";
import { useInterventionStore } from "@/stores/intervention";
import { useSessionStore } from "@/stores/session";

type Interaction = {
  id: string;
  channel: string;
  direction?: string;
  status: string;
  disposition_code: string;
  customer?: { id: string; display_name: string } | null;
  queue?: { id: string; name: string } | null;
  is_simulation?: boolean;
  ai_enrichment_status?: string;
  started_at?: string | null;
  ended_at?: string | null;
};

type Recording = {
  id: string;
  status: string;
  duration_seconds?: number | null;
  storage_kind?: string;
};

type Transcript = {
  id: string;
  status: string;
  word_count: number;
  text?: string;
};

type Summary = {
  version: number;
  status: string;
  review_status: string;
  summary: string;
  executive_summary: string;
  primary_intent: string;
  issue_category: string;
  disposition_draft: string;
  ai_enrichment_status: string;
  session_usage: Record<string, unknown>;
};

type Agent = { id: string; name: string };

export default function InteractionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const role = useSessionStore((state) => state.principal?.role);
  const startMonitor = useInterventionStore((state) => state.start);
  const [interaction, setInteraction] = useState<Interaction | null>(null);
  const [tools, setTools] = useState<ToolCardItem[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playbackUrl, setPlaybackUrl] = useState<string>("");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [agentId, setAgentId] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  const persona = useSessionStore((state) => state.principal?.persona ?? "unrecognised");
  // Saving a conversation as a test is a builder action (voice agents), not something agents can do.
  const canBuild = personaAllows(persona, "/app/designer/voice-agents");
  const canReview = personaAllows(persona, "/app/supervisor/qa-studio");

  const loadArtifacts = useCallback(async () => {
    const [row, toolRows, recordingRows, transcriptRows, agentRows, summaryRow, qualityRows] =
      await Promise.all([
        tenantApi<Interaction>(`/interactions/${params.id}`),
        tenantPage<ToolCardItem>(`/interactions/${params.id}/tools`).catch(() => []),
        tenantPage<Recording>(`/interactions/${params.id}/recordings`).catch(() => []),
        tenantPage<Transcript>(`/interactions/${params.id}/transcripts`).catch(() => []),
        // Only builders may list voice agents; an agent's 403 here must not hide the conversation.
        tenantPage<Agent>("/voice-agents").catch(() => [] as Agent[]),
        tenantApi<Summary>(`/interactions/${params.id}/summary`).catch(() => null),
        // Agents get their own evaluations only; others' 404/empty must not hide the page.
        tenantPage<Evaluation>(`/interactions/quality?interaction_id=${params.id}`).catch(() => [] as Evaluation[]),
      ]);
    setInteraction(row);
    setTools(toolRows);
    setRecordings(recordingRows);
    setTranscripts(transcriptRows);
    setSummary(summaryRow);
    setEvaluation(qualityRows[0] ?? null);
    setAgents(agentRows);
    if (agentRows[0]) setAgentId((current) => current || agentRows[0].id);
  }, [params.id]);

  useEffect(() => {
    loadArtifacts().catch(() => setError("Could not load this interaction."));
  }, [loadArtifacts]);

  useEffect(() => {
    const pendingRecording = recordings.some((row) => row.status === "pending");
    const enrichmentPending =
      summary?.ai_enrichment_status === "pending" ||
      summary?.ai_enrichment_status === "in_progress" ||
      interaction?.ai_enrichment_status === "pending" ||
      interaction?.ai_enrichment_status === "in_progress";
    if (!pendingRecording && !enrichmentPending) return;
    const timer = window.setInterval(() => {
      void loadArtifacts().catch(() => undefined);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [recordings, summary, interaction, loadArtifacts]);

  async function playRecording(recordingId: string) {
    setBusy(true);
    setError("");
    try {
      const result = await tenantApi<{ url: string }>(
        `/interactions/${params.id}/recordings/${recordingId}/playback`,
      );
      setPlaybackUrl(result.url);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Recording is not ready for playback yet.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function listenLive() {
    setBusy(true);
    setError("");
    try {
      const joined = await tenantApi<{ token: string; livekit_url: string }>(`/workspace/interactions/${params.id}/listen`, { method: "POST" });
      if (!joined.token) {
        setError("This conversation has no live audio to join.");
        return;
      }
      startMonitor({ interactionId: params.id, customerName: interaction?.customer?.display_name ?? "this caller", url: joined.livekit_url, token: joined.token });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not start listening.");
    } finally {
      setBusy(false);
    }
  }

  async function saveAsScenario() {
    if (!agentId) {
      setError("Pick a voice agent to save the scenario under.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await tenantApi(`/voice-agents/${agentId}/scenarios/derive`, {
        method: "POST",
        body: JSON.stringify({
          interaction_id: params.id,
          name: `From ${params.id.slice(0, 8)}`,
        }),
      });
      setToast("Scenario group saved on the selected voice agent.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save scenario.");
    } finally {
      setBusy(false);
    }
  }

  const durationSeconds =
    interaction?.started_at && interaction?.ended_at
      ? Math.max(
          0,
          (new Date(interaction.ended_at).getTime() -
            new Date(interaction.started_at).getTime()) /
            1000,
        )
      : null;
  const enrichment = summary?.ai_enrichment_status || interaction?.ai_enrichment_status;
  const channelName = interaction ? (CHANNEL_LABEL[interaction.channel] ?? humanize(interaction.channel)) : "";

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow={interaction ? `${channelName} · ${humanize(interaction.direction ?? "inbound")}${interaction.queue ? ` · ${interaction.queue.name}` : ""}` : "Interaction"}
        title={interaction ? (interaction.customer?.display_name ?? "Unknown caller") : "Interaction"}
        description={interaction?.started_at ? `Started ${formatDateTime(interaction.started_at)}. Summary, transcript, recordings and tool calls are below.` : "Summary, transcript, recordings and tool calls."}
        actions={
          <Button variant="ghost" onClick={() => router.back()}>
            Back
          </Button>
        }
      />
      {interaction ? (
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={interaction.status} />
          {interaction.disposition_code ? <Badge variant="outline">Outcome: {humanize(interaction.disposition_code)}</Badge> : null}
          {interaction.is_simulation ? <Badge variant="secondary">Simulation</Badge> : null}
          {role === "supervisor" && ["in_progress", "active"].includes(interaction.status) ? (
            <Button data-cy="listen-live" size="sm" variant="outline" disabled={busy} onClick={() => void listenLive()}>
              Listen live
            </Button>
          ) : null}
          {interaction.customer ? (
            <Link href={`/app/customers/${interaction.customer.id}`} className="text-brand-text text-sm hover:underline">
              View customer →
            </Link>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="text-sm text-critical">{error}</p> : null}
      {toast ? <p className="text-sm text-verified">{toast}</p> : null}

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border p-3">
          <p className="text-muted-foreground text-xs uppercase">Duration</p>
          <p className="text-lg font-medium tabular-nums">
            {formatDuration(durationSeconds)}
          </p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-muted-foreground text-xs uppercase">AI summary</p>
          <p className="text-lg font-medium">
            {!enrichment || enrichment === "not_applicable" ? "Not needed" : humanize(enrichment)}
          </p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-muted-foreground text-xs uppercase">Usage</p>
          <p className="text-sm">
            {summary?.session_usage && Object.keys(summary.session_usage).length > 0
              ? JSON.stringify(summary.session_usage)
              : "—"}
          </p>
        </div>
      </section>

      {interaction ? <ReplayTimeline interactionId={interaction.id} /> : null}

      {evaluation ? (
        <section className="space-y-4 rounded-lg border p-4" data-cy="conversation-quality">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-medium">Quality review</h2>
            <span className="text-sm tabular-nums">
              {isScored(evaluation) ? `${evaluation.total_score}/100` : <span className="text-muted-foreground">Not scored yet</span>}
            </span>
          </div>
          <QualityScorecard
            evaluation={evaluation}
            onSeek={
              playbackUrl
                ? (ms) => {
                    const audio = audioRef.current;
                    if (!audio) return;
                    audio.currentTime = ms / 1000;
                    void audio.play().catch(() => undefined);
                  }
                : undefined
            }
          />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h3 className="text-muted-foreground text-xs uppercase">Reviewer notes</h3>
              <ReviewerNotes evaluation={evaluation} canReview={canReview} onChange={setEvaluation} />
            </div>
            <div className="space-y-2">
              <h3 className="text-muted-foreground text-xs uppercase">Agent response</h3>
              <AgentResponse evaluation={evaluation} onChange={setEvaluation} />
            </div>
          </div>
        </section>
      ) : null}

      <section className="space-y-2 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Post-call summary</h2>
        {summary && (summary.executive_summary || summary.summary) ? (
          <div className="space-y-2 text-sm">
            <p>{summary.executive_summary || summary.summary}</p>
            <div className="flex flex-wrap gap-2">
              {summary.primary_intent ? (
                <Badge variant="secondary">Intent: {humanize(summary.primary_intent)}</Badge>
              ) : null}
              {summary.disposition_draft ? (
                <Badge variant="outline">Suggested outcome: {humanize(summary.disposition_draft)}</Badge>
              ) : null}
              {summary.review_status ? (
                <Badge variant="outline">Review: {humanize(summary.review_status)}</Badge>
              ) : null}
            </div>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            Summary not ready yet
            {interaction?.ai_enrichment_status === "pending" ||
            interaction?.ai_enrichment_status === "in_progress"
              ? " — enrichment is running."
              : "."}
          </p>
        )}
      </section>

      {canBuild ? (
      <section className="space-y-2 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Turn this into a test</h2>
        <p className="text-muted-foreground text-sm">
          Use this real conversation as a repeatable test for a voice agent. We draft the scenario from what was said; you review it before it runs. Nothing goes live.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="rounded border px-2 py-1 text-sm"
            value={agentId}
            onChange={(event) => setAgentId(event.target.value)}
          >
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </select>
          <Button disabled={busy || !agentId} size="sm" onClick={() => void saveAsScenario()}>
            Save as test scenario
          </Button>
        </div>
      </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Recordings</h2>
        {recordings.length === 0 ? (
          <p className="text-muted-foreground text-sm">No recording for this interaction. Turn on recording in the voice agent’s Recording settings to capture future calls.</p>
        ) : null}
        {recordings.map((recording) => (
          <div key={recording.id} className="space-y-2 rounded-lg border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{humanize(recording.status)}</Badge>
              {recording.duration_seconds != null ? (
                <span className="text-muted-foreground text-xs">
                  {recording.duration_seconds}s
                </span>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                disabled={busy || recording.status === "purged"}
                onClick={() => void playRecording(recording.id)}
              >
                Play
              </Button>
            </div>
            {playbackUrl ? (
              <audio ref={audioRef} className="w-full" controls src={playbackUrl} preload="metadata" />
            ) : null}
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium">Transcripts</h2>
        {transcripts.length === 0 ? (
          <p className="text-muted-foreground text-sm">No transcript yet. Transcripts are produced after a call ends.</p>
        ) : null}
        {transcripts.map((transcript) => (
          <div key={transcript.id} className="space-y-2 rounded-lg border p-3">
            <p className="text-sm">
              {humanize(transcript.status)} · {transcript.word_count} words
            </p>
            {transcript.text ? (
              <pre className="bg-muted/40 max-h-64 overflow-auto rounded p-3 text-xs whitespace-pre-wrap">
                {transcript.text}
              </pre>
            ) : (
              <p className="text-muted-foreground text-sm">Transcript text not available yet.</p>
            )}
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Tool calls</h2>
        {tools.length === 0 ? <p className="text-muted-foreground text-sm">The agent didn’t call any tools (lookups or actions) in this interaction.</p> : null}
        {tools.map((tool) => (
          <ToolCard key={tool.id} item={tool} />
        ))}
      </section>
    </main>
  );
}
