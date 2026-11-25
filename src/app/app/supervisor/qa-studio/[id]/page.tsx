"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { tenantApi, tenantPage } from "@/lib/api";
import { StatusBadge } from "@/components/console/list-shell";
import { humanize } from "@/lib/format";
import { maskPII } from "@/lib/pii";
import { isPlaceholderScore, rubricLabel, scoreTone, type Evaluation } from "@/lib/qa";
import { cn } from "@/lib/utils";


type Transcript = {
  id: string;
  format: string;
  status: string;
  word_count: number;
  text?: string;
};

export default function QaEvaluationPage() {
  const params = useParams<{ id: string }>();
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await tenantPage<Evaluation>("/interactions/quality?page_size=100");
        const match = rows.find((row) => row.id === params.id) || null;
        if (!match) {
          if (!cancelled) {
            setEvaluation(null);
            setError("Evaluation not found.");
          }
          return;
        }
        if (!cancelled) {
          setEvaluation(match);
          setError("");
        }
        try {
          const lines = await tenantApi<Transcript[]>(
            `/interactions/${match.interaction_id}/transcripts`,
          );
          if (!cancelled) setTranscripts(Array.isArray(lines) ? lines : []);
        } catch {
          if (!cancelled) setTranscripts([]);
        }
      } catch {
        if (!cancelled) setError("Could not load evaluation.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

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
                {isPlaceholderScore(evaluation) ? (
                  <Badge variant="outline" className="text-muted-foreground">Not scored yet</Badge>
                ) : (
                  <>
                    <span className="text-2xl font-semibold tabular-nums">{evaluation.total_score}</span>
                    <Badge variant="outline" className={scoreTone(evaluation.total_score).className}>
                      {scoreTone(evaluation.total_score).label}
                    </Badge>
                  </>
                )}
              </div>
            }
          />

          <div className="grid gap-6 lg:grid-cols-2">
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
                      <div className="text-muted-foreground mb-1 flex items-center gap-2 text-[11px]">
                        <span className="font-semibold tracking-wide uppercase">{line.format}</span>
                        <span>{line.status}</span>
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

            <Card>
              <CardHeader>
                <CardTitle>Score</CardTitle>
                <CardDescription>How the conversation scored on each part of the rubric</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                {isPlaceholderScore(evaluation) ? (
                  <p className="text-muted-foreground">
                    Automatic scoring hasn’t run for this conversation yet, so there is no breakdown to show.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {Object.entries(evaluation.score_breakdown ?? {}).map(([name, value]) => {
                      const max = 20;
                      const pct = Math.min(100, Math.round((value / max) * 100));
                      return (
                        <li key={name} className="space-y-1">
                          <div className="flex justify-between gap-3">
                            <span>{name}</span>
                            <span className="font-medium tabular-nums">{value}/{max}</span>
                          </div>
                          <div className="bg-muted h-2 overflow-hidden rounded-full" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={name}>
                            <div className={cn("h-full rounded-full", pct >= 85 ? "bg-emerald-500" : pct >= 70 ? "bg-amber-500" : "bg-red-500")} style={{ width: `${pct}%` }} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/app/interactions/${evaluation.interaction_id}`}>
                    Open full conversation
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </main>
  );
}
