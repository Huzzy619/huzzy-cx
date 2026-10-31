"use client";

import { AlertTriangle, ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { maskPII } from "@/lib/pii";
import { qaEvaluations, qaScorecard, qaTranscript } from "@/lib/supervisor-data";
import { cn } from "@/lib/utils";

export default function QaEvaluationPage() {
  const params = useParams<{ id: string }>();
  const evaluation = qaEvaluations.find((item) => item.id === params.id) ?? qaEvaluations[0];
  const [scores, setScores] = useState<number[]>(qaScorecard.map((item) => item.awarded));
  const [note, setNote] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toast, setToast] = useState("");

  const total = useMemo(() => qaScorecard.reduce((sum, item) => sum + item.points, 0), []);
  const awarded = scores.reduce((sum, value) => sum + value, 0);
  const percent = Math.round((awarded / total) * 100);

  return (
    <main className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 mb-2 w-fit" asChild>
          <Link href="/app/supervisor/qa-studio">
            <ArrowLeft size={14} /> QA Studio
          </Link>
        </Button>
        <PageHeader
          className="mb-0"
          title={evaluation.customer}
          description={`${evaluation.agent} · ${evaluation.queue} · ${evaluation.date}`}
          actions={
            <Card className="gap-0 py-3">
              <CardContent className="flex flex-col items-end px-4">
                <span className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
                  Score
                </span>
                <span className="text-2xl font-semibold tabular-nums">{percent}%</span>
                <span className="text-muted-foreground text-xs">
                  {awarded} / {total} points
                </span>
              </CardContent>
            </Card>
          }
        />
      </div>

      {evaluation.flags.length > 0 ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>
            Flagged for {evaluation.flags.join(", ").toLowerCase()} — review the transcript
            carefully.
          </span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Transcript</CardTitle>
            <CardDescription>Redacted preview of the conversation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {qaTranscript.map((line, index) => (
              <div
                key={index}
                className={cn(
                  "rounded-lg border px-3 py-2.5",
                  line.speaker === "Agent" ? "bg-muted/40" : "bg-background",
                )}
              >
                <div className="text-muted-foreground mb-1 flex items-center gap-2 text-[11px]">
                  <span className="font-mono">{line.time}</span>
                  <span className="font-semibold tracking-wide uppercase">{line.speaker}</span>
                </div>
                <p className="text-sm leading-relaxed">{maskPII(line.text)}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Scorecard</CardTitle>
            <CardDescription>Adjust each category, then submit</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {qaScorecard.map((item, index) => (
              <div key={item.category} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{item.category}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {scores[index]} / {item.points}
                  </span>
                </div>
                <input
                  aria-label={item.category}
                  type="range"
                  min={0}
                  max={item.points}
                  value={scores[index]}
                  className="accent-brand w-full"
                  onChange={(event) =>
                    setScores((prev) =>
                      prev.map((value, i) => (i === index ? Number(event.target.value) : value)),
                    )
                  }
                />
              </div>
            ))}

            <div className="space-y-2">
              <Label htmlFor="coaching-note">Coaching note</Label>
              <Textarea
                id="coaching-note"
                aria-label="Coaching note"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Feedback for the agent…"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setScores(qaScorecard.map((item) => item.awarded))}
              >
                Reset
              </Button>
              <Button onClick={() => setDialogOpen(true)}>
                <Check size={14} /> Submit evaluation
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ActionDialog
        open={dialogOpen}
        title="Submit this evaluation?"
        description={`${evaluation.customer} · ${percent}% score`}
        consequence="The agent will be notified with your coaching note. In this preview nothing is saved or sent."
        confirmLabel="Submit evaluation"
        onConfirm={() => setToast("Evaluation submitted locally in this preview.")}
        onClose={() => setDialogOpen(false)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
