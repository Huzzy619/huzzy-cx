"use client";

import { Clock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, tenantApi } from "@/lib/api";
import { formatClock, formatDateTime, humanize } from "@/lib/format";
import { DIMENSION_MAX, isScored, type Evaluation, type Evidence } from "@/lib/qa";
import { cn } from "@/lib/utils";

function message(error: unknown, fallback: string) {
  return error instanceof ApiError && error.message ? error.message : fallback;
}

function EvidenceChip({ item, onSeek }: { item: Evidence; onSeek?: (ms: number) => void }) {
  const at = item.start_ms;
  const label = at === null ? "—" : formatClock(Math.floor(at / 1000));
  return (
    <li className="flex items-start gap-2 text-xs" data-cy="qa-evidence">
      {at !== null && onSeek ? (
        <button
          type="button"
          className="text-brand-text inline-flex shrink-0 items-center gap-1 font-medium tabular-nums hover:underline"
          onClick={() => onSeek(at)}
          aria-label={`Play from ${label}`}
          data-cy="qa-evidence-seek"
        >
          <Clock size={12} /> {label}
        </button>
      ) : (
        <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1 tabular-nums">
          <Clock size={12} /> {label}
        </span>
      )}
      <span className="text-muted-foreground">{item.note}</span>
    </li>
  );
}

export function QualityScorecard({ evaluation, onSeek }: { evaluation: Evaluation; onSeek?: (ms: number) => void }) {
  if (!isScored(evaluation)) {
    return (
      <div className="space-y-1 text-sm" data-cy="qa-not-scored">
        <p className="font-medium">Not scored yet</p>
        {evaluation.status === "failed" ? (
          <p className="text-muted-foreground">
            Grading failed{evaluation.failure_reason ? ` (${humanize(evaluation.failure_reason.split(":")[0])})` : ""}. No score
            is shown until it succeeds.
          </p>
        ) : (
          <p className="text-muted-foreground">This conversation is waiting to be graded.</p>
        )}
      </div>
    );
  }
  const evidence = evaluation.evidence ?? [];
  return (
    <ul className="space-y-4">
      {Object.entries(evaluation.score_breakdown ?? {}).map(([name, value]) => {
        const pct = Math.min(100, Math.round((value / DIMENSION_MAX) * 100));
        const items = evidence.filter((item) => item.dimension === name);
        return (
          <li key={name} className="space-y-1">
            <div className="flex justify-between gap-3">
              <span>{name}</span>
              <span className="font-medium tabular-nums">
                {value}/{DIMENSION_MAX}
              </span>
            </div>
            <div
              className="bg-muted h-2 overflow-hidden rounded-full"
              role="progressbar"
              aria-valuenow={value}
              aria-valuemin={0}
              aria-valuemax={DIMENSION_MAX}
              aria-label={name}
            >
              <div
                className={cn("h-full rounded-full", pct >= 85 ? "bg-verified" : pct >= 70 ? "bg-degraded" : "bg-critical")}
                style={{ width: `${pct}%` }}
              />
            </div>
            {items.length ? (
              <ul className="space-y-1 pt-1">
                {items.map((item, index) => (
                  <EvidenceChip key={`${name}-${index}`} item={item} onSeek={onSeek} />
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function ReviewerNotes({
  evaluation,
  canReview,
  onChange,
}: {
  evaluation: Evaluation;
  canReview: boolean;
  onChange: (next: Evaluation) => void;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const notes = evaluation.reviewer_notes ?? [];

  async function save() {
    setBusy(true);
    try {
      const next = await tenantApi<Evaluation>(`/interactions/quality/${evaluation.id}/notes`, {
        method: "POST",
        body: JSON.stringify({ body: draft }),
      });
      onChange(next);
      setDraft("");
      toast.success("Note added");
    } catch (error) {
      toast.error(message(error, "Could not save the note."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 text-sm" data-cy="qa-notes">
      {notes.length ? (
        <ul className="space-y-2">
          {notes.map((note, index) => (
            <li key={`${note.created_at}-${index}`} className="bg-muted/40 rounded-lg border px-3 py-2">
              <p className="whitespace-pre-wrap">{note.body}</p>
              <p className="text-muted-foreground mt-1 text-2xs">
                {note.author_name || "Reviewer"} · {formatDateTime(note.created_at)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">No reviewer notes yet.</p>
      )}
      {canReview ? (
        <div className="space-y-2">
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Coaching note for the agent…"
            aria-label="Reviewer note"
            data-cy="qa-note-input"
          />
          <Button size="sm" disabled={busy || !draft.trim()} onClick={() => void save()} data-cy="qa-note-save">
            Add note
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function AgentResponse({ evaluation, onChange }: { evaluation: Evaluation; onChange: (next: Evaluation) => void }) {
  const [disputing, setDisputing] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function respond(decision: "acknowledged" | "disputed") {
    setBusy(true);
    try {
      const next = await tenantApi<Evaluation>(`/interactions/quality/${evaluation.id}/ack`, {
        method: "POST",
        body: JSON.stringify({ decision, note: decision === "disputed" ? note : "" }),
      });
      onChange(next);
      setDisputing(false);
      toast.success(decision === "disputed" ? "Dispute sent to your supervisor" : "Review acknowledged");
    } catch (error) {
      toast.error(message(error, "Could not send your response."));
    } finally {
      setBusy(false);
    }
  }

  const ack = evaluation.agent_ack ?? "none";
  if (ack !== "none") {
    return (
      <div className="space-y-1 text-sm" data-cy="qa-agent-response">
        <p className={cn("font-medium", ack === "disputed" ? "text-degraded" : "text-verified")}>
          {ack === "disputed" ? "Disputed by the agent" : "Acknowledged by the agent"}
          {evaluation.acked_at ? <span className="text-muted-foreground font-normal"> · {formatDateTime(evaluation.acked_at)}</span> : null}
        </p>
        {evaluation.dispute_note ? <p className="text-muted-foreground whitespace-pre-wrap">{evaluation.dispute_note}</p> : null}
      </div>
    );
  }
  if (!evaluation.can_acknowledge) {
    return (
      <p className="text-muted-foreground text-sm" data-cy="qa-agent-response">
        {isScored(evaluation) ? "The agent hasn’t responded yet." : "The agent can respond once the conversation is scored."}
      </p>
    );
  }
  return (
    <div className="space-y-2 text-sm" data-cy="qa-agent-response">
      {disputing ? (
        <>
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What do you disagree with? Cite the moment if you can."
            aria-label="Dispute note"
            data-cy="qa-dispute-input"
          />
          <div className="flex gap-2">
            <Button size="sm" disabled={busy || !note.trim()} onClick={() => void respond("disputed")} data-cy="qa-dispute-send">
              Send dispute
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setDisputing(false)}>
              Cancel
            </Button>
          </div>
        </>
      ) : (
        <div className="flex gap-2">
          <Button size="sm" disabled={busy} onClick={() => void respond("acknowledged")} data-cy="qa-ack">
            Acknowledge
          </Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setDisputing(true)} data-cy="qa-dispute">
            Dispute
          </Button>
        </div>
      )}
    </div>
  );
}
