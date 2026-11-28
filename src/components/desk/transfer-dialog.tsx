"use client";

import { Textarea } from "@/components/ui/textarea";
import { ArrowRightLeft, Check, Waypoints } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ApiError, tenantApi } from "@/lib/api";
import { loadQueues, type QueueOption } from "@/lib/desk";
import { cn } from "@/lib/utils";

/** Transfer to another queue. Calls the real transfer API; nothing is simulated locally. */
export function TransferDialog({
  open,
  interactionId,
  currentQueueId,
  onClose,
  onDone,
}: {
  open: boolean;
  interactionId: string;
  currentQueueId?: string | null;
  onClose: () => void;
  onDone: (queueName: string) => void;
}) {
  const [queues, setQueues] = useState<QueueOption[]>([]);
  const [selected, setSelected] = useState("");
  // Warm by default: the next person gets a briefing (INT-21).
  const [mode, setMode] = useState<"warm" | "cold">("warm");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setSelected("");
    setMode("warm");
    setNote("");
    setError("");
    setLoading(true);
    loadQueues()
      .then(setQueues)
      .catch(() => setError("Could not load queues."))
      .finally(() => setLoading(false));
    // Reset only when the dialog opens: the screen-pop refreshes every few seconds and must not
    // wipe the agent's half-made choice.
  }, [open]);
  const destinations = queues.filter((queue) => queue.id !== currentQueueId);

  async function transfer() {
    setBusy(true);
    setError("");
    try {
      await tenantApi(`/interactions/${interactionId}/transfer`, { method: "POST", body: JSON.stringify({ queue_id: selected, mode, handover_note: mode === "warm" ? note.trim() : "" }) });
      onDone(queues.find((queue) => queue.id === selected)?.name ?? "the queue");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The transfer didn’t go through.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <span className="bg-brand/10 text-brand-text mb-1 grid size-10 place-items-center rounded-xl">
            <ArrowRightLeft size={19} />
          </span>
          <DialogTitle>Transfer to another queue</DialogTitle>
          <DialogDescription>The customer goes back into the chosen queue with the full context. You’ll move to wrap-up.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2" role="radiogroup" aria-label="Destination queue">
          {loading ? <p className="text-muted-foreground text-sm">Loading queues…</p> : null}
          {!loading && destinations.length === 0 && !error ? (
            <p className="text-muted-foreground text-sm">There is no other queue to transfer to. Create one under Oversight → Queues.</p>
          ) : null}
          {destinations.map((queue) => (
            <button
              key={queue.id}
              type="button"
              role="radio"
              aria-checked={selected === queue.id}
              onClick={() => setSelected(queue.id)}
              className={cn("flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm transition-colors", selected === queue.id ? "border-brand bg-brand/5" : "hover:bg-muted/40")}
            >
              <Waypoints size={16} className="text-muted-foreground" />
              <span className="flex-1 font-medium">{queue.name}</span>
              {selected === queue.id ? <Check size={15} className="text-brand-text" /> : null}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <div className="flex gap-1" role="radiogroup" aria-label="Transfer type">
            {(["warm", "cold"] as const).map((option) => (
              <Button
                key={option}
                type="button"
                size="sm"
                role="radio"
                aria-checked={mode === option}
                data-cy={`transfer-mode-${option}`}
                variant={mode === option ? "default" : "outline"}
                onClick={() => setMode(option)}
              >
                {option === "warm" ? "Warm (with a note)" : "Cold"}
              </Button>
            ))}
          </div>
          {mode === "warm" ? (
            <div className="space-y-1">
              <label htmlFor="transfer-note" className="text-sm font-medium">
                Handover note <span className="text-muted-foreground font-normal">(required)</span>
              </label>
              <Textarea
                id="transfer-note"
                data-cy="transfer-note"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="What the next person needs to know: the issue, what's been checked, what's left."
              />
            </div>
          ) : (
            <p className="text-degraded text-sm">The next person won’t get a briefing. They’ll see the timeline, but nothing from you.</p>
          )}
        </div>
        {error ? (
          <p role="alert" className="text-sm text-critical">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button data-cy="transfer-confirm" disabled={!selected || busy || (mode === "warm" && !note.trim())} onClick={() => void transfer()}>
            {busy ? "Transferring…" : "Transfer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
