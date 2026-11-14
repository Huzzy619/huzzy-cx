"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { ToolCard, type ToolCardItem } from "@/components/tool-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type Interaction = {
  id: string;
  channel: string;
  status: string;
  disposition_code: string;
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
  const [interaction, setInteraction] = useState<Interaction | null>(null);
  const [tools, setTools] = useState<ToolCardItem[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [playbackUrl, setPlaybackUrl] = useState<string>("");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [agentId, setAgentId] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  const loadArtifacts = useCallback(async () => {
    const [row, toolRows, recordingRows, transcriptRows, agentRows, summaryRow] =
      await Promise.all([
        tenantApi<Interaction>(`/interactions/${params.id}`),
        tenantPage<ToolCardItem>(`/interactions/${params.id}/tools`),
        tenantPage<Recording>(`/interactions/${params.id}/recordings`).catch(() => []),
        tenantPage<Transcript>(`/interactions/${params.id}/transcripts`).catch(() => []),
        tenantPage<Agent>("/voice-agents"),
        tenantApi<Summary>(`/interactions/${params.id}/summary`).catch(() => null),
      ]);
    setInteraction(row);
    setTools(toolRows);
    setRecordings(recordingRows);
    setTranscripts(transcriptRows);
    setSummary(summaryRow);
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
          Math.round(
            (new Date(interaction.ended_at).getTime() -
              new Date(interaction.started_at).getTime()) /
              1000,
          ),
        )
      : null;

  return (
    <main className="space-y-6">
      <PageHeader
        title={interaction ? `${interaction.channel} interaction` : "Interaction"}
        description="Recordings, transcript, post-call summary and tool calls for this interaction."
        actions={
          <Button variant="ghost" asChild>
            <Link href="/app/workspace/history">Back to history</Link>
          </Button>
        }
      />
      {interaction ? (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{interaction.status}</Badge>
          {interaction.is_simulation ? <Badge variant="secondary">Simulation</Badge> : null}
          {interaction.ai_enrichment_status ? (
            <Badge variant="outline">AI: {interaction.ai_enrichment_status}</Badge>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {toast ? <p className="text-sm text-emerald-700">{toast}</p> : null}

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border p-3">
          <p className="text-muted-foreground text-xs uppercase">Duration</p>
          <p className="text-lg font-medium tabular-nums">
            {durationSeconds == null ? "—" : `${durationSeconds}s`}
          </p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-muted-foreground text-xs uppercase">Enrichment</p>
          <p className="text-lg font-medium">
            {summary?.ai_enrichment_status || interaction?.ai_enrichment_status || "—"}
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

      <section className="space-y-2 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Post-call summary</h2>
        {summary && (summary.executive_summary || summary.summary) ? (
          <div className="space-y-2 text-sm">
            <p>{summary.executive_summary || summary.summary}</p>
            <div className="flex flex-wrap gap-2">
              {summary.primary_intent ? (
                <Badge variant="secondary">Intent: {summary.primary_intent}</Badge>
              ) : null}
              {summary.disposition_draft ? (
                <Badge variant="outline">Disposition: {summary.disposition_draft}</Badge>
              ) : null}
              {summary.review_status ? (
                <Badge variant="outline">Review: {summary.review_status}</Badge>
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

      <section className="space-y-2 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Save as scenario</h2>
        <p className="text-muted-foreground text-sm">
          Build a heuristic Cloud scenario draft from this session&apos;s events (draft group only).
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
            Save as scenario
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Recordings</h2>
        {recordings.length === 0 ? (
          <p className="text-muted-foreground text-sm">No recordings.</p>
        ) : null}
        {recordings.map((recording) => (
          <div key={recording.id} className="space-y-2 rounded-lg border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{recording.status}</Badge>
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
              <audio className="w-full" controls src={playbackUrl} preload="metadata" />
            ) : null}
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium">Transcripts</h2>
        {transcripts.length === 0 ? (
          <p className="text-muted-foreground text-sm">No transcripts.</p>
        ) : null}
        {transcripts.map((transcript) => (
          <div key={transcript.id} className="space-y-2 rounded-lg border p-3">
            <p className="text-sm">
              {transcript.status} · {transcript.word_count} words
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
        <h2 className="text-sm font-medium">Tools</h2>
        {tools.length === 0 ? <p className="text-muted-foreground text-sm">No tool calls.</p> : null}
        {tools.map((tool) => (
          <ToolCard key={tool.id} item={tool} />
        ))}
      </section>
    </main>
  );
}
