"use client";

import { ArrowLeft, Play } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { AgentResponse, QualityScorecard, ReviewerNotes } from "@/components/quality/quality-review-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";
import { humanize } from "@/lib/format";
import { maskPII } from "@/lib/pii";
import { isScored, rubricLabel, scoreTone, type Evaluation } from "@/lib/qa";
import { cn } from "@/lib/utils";

type Transcript = {
  id: string;
  format: string;
  status: string;
  word_count: number;
  text?: string;
};

type Recording = { id: string; status: string };

export default function QaEvaluationPage() {
  const params = useParams<{ id: string }>();
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [playbackUrl, setPlaybackUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const audioRef = useRef<HTMLAudioElement>(null);
  const pendingSeek = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const match = await tenantApi<Evaluation>(`/interactions/quality/${params.id}`);
        if (cancelled) return;
        setEvaluation(match);
        setError("");
        const [lines, recordingRows] = await Promise.all([
          tenantApi<Transcript[]>(`/interactions/${match.interaction_id}/transcripts`).catch(() => []),
          tenantPage<Recording>(`/interactions/${match.interaction_id}/recordings`).catch(() => [] as Recording[]),
        ]);
        if (!cancelled) {
          setTranscripts(Array.isArray(lines) ? lines : []);
          setRecordings(recordingRows);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError && err.status === 404 ? "Evaluation not found." : "Could not load evaluation.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  const available = recordings.find((row) => row.status === "available");

  async function loadAudio(): Promise<boolean> {
    if (playbackUrl) return true;
    if (!evaluation || !available) return false;
    try {
      const row = await tenantApi<{ url?: string | null }>(
        `/interactions/${evaluation.interaction_id}/recordings/${available.id}/playback`,
      );
      if (!row.url) throw new Error("not ready");
      setPlaybackUrl(row.url);
      return true;
    } catch {
      toast.error("The recording isn’t ready for playback yet.");
      return false;
    }
  }

  async function seek(ms: number) {
    const audio = audioRef.current;
    if (audio && playbackUrl) {
      audio.currentTime = ms / 1000;
      void audio.play().catch(() => undefined);
      return;
    }
    pendingSeek.current = ms;
    await loadAudio();
  }

  function onAudioReady() {
    const audio = audioRef.current;
    if (audio && pendingSeek.current !== null) {
      audio.currentTime = pendingSeek.current / 1000;
      pendingSeek.current = null;
      void audio.play().catch(() => undefined);
    }
  }

  const scored = evaluation ? isScored(evaluation) : false;

  return (
    <main className="space-y-6">
      <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 w-fit" asChild>
        <Link href="/app/supervisor/qa-studio">
          <ArrowLeft size={14} /> Quality reviews
        </Link>
      </Button>

      {loading ? (
        <p className="text-muted-foreground text-sm">Loading…</p>
      ) : error || !evaluation ? (
        <PageHeader title="Evaluation not found" description={error || "This evaluation is not available."} />
      ) : (
        <>
          <PageHeader
            eyebrow="Quality review"
            title={evaluation.customer_name || "Unknown caller"}
            description={`${rubricLabel(evaluation.rubric_key)} · ${humanize(evaluation.channel)} conversation`}
            actions={
              <div className="flex items-center gap-2">
                <StatusBadge status={evaluation.status} />
                {scored && evaluation.total_score !== null ? (
                  <>
                    <span className="text-2xl font-semibold tabular-nums">{evaluation.total_score}</span>
                    <Badge variant="outline" className={scoreTone(evaluation.total_score).className}>
                      {scoreTone(evaluation.total_score).label}
                    </Badge>
                  </>
                ) : (
                  <span className="text-muted-foreground text-sm">Not scored yet</span>
                )}
              </div>
            }
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Recording</CardTitle>
                  <CardDescription>Evidence times jump the audio to that moment</CardDescription>
                </CardHeader>
                <CardContent>
                  {playbackUrl ? (
                    <audio
                      ref={audioRef}
                      className="w-full"
                      controls
                      src={playbackUrl}
                      preload="metadata"
                      onLoadedMetadata={onAudioReady}
                      data-cy="qa-audio"
                    />
                  ) : available ? (
                    <Button size="sm" variant="outline" onClick={() => void loadAudio()} data-cy="qa-load-audio">
                      <Play size={14} /> Play recording
                    </Button>
                  ) : (
                    <p className="text-muted-foreground text-sm">No recording for this conversation.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Transcript</CardTitle>
                  <CardDescription>Redacted conversation for this interaction</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {transcripts.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No transcript available yet.</p>
                  ) : (
                    transcripts.map((line) => (
                      <div key={line.id} className={cn("rounded-lg border bg-muted/40 px-3 py-2.5")}>
                        <div className="text-muted-foreground mb-1 flex items-center gap-2 text-2xs">
                          <span className="font-semibold tracking-wide uppercase">{line.format}</span>
                          <span>{humanize(line.status)}</span>
                          <span className="tabular-nums">{line.word_count} words</span>
                        </div>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">
                          {maskPII(line.text || "") || "Transcript text not available."}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Score</CardTitle>
                  <CardDescription>How the conversation scored on each part of the rubric, with the moments behind it</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <QualityScorecard evaluation={evaluation} onSeek={available ? (ms) => void seek(ms) : undefined} />
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/app/interactions/${evaluation.interaction_id}`}>Open full conversation</Link>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Reviewer notes</CardTitle>
                  <CardDescription>Coaching for the agent who handled this conversation</CardDescription>
                </CardHeader>
                <CardContent>
                  <ReviewerNotes evaluation={evaluation} canReview onChange={setEvaluation} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Agent response</CardTitle>
                  <CardDescription>The agent acknowledges or disputes the review from the conversation page</CardDescription>
                </CardHeader>
                <CardContent>
                  <AgentResponse evaluation={evaluation} onChange={setEvaluation} />
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
