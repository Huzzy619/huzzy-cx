"use client";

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
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setSelected("");
    setError("");
    setLoading(true);
    loadQueues()
      .then((rows) => setQueues(rows.filter((queue) => queue.id !== currentQueueId)))
      .catch(() => setError("Could not load queues."))
      .finally(() => setLoading(false));
  }, [open, currentQueueId]);

  async function transfer() {
    setBusy(true);
    setError("");
    try {
      await tenantApi(`/interactions/${interactionId}/transfer`, { method: "POST", body: JSON.stringify({ queue_id: selected }) });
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
          <span className="bg-brand/10 text-brand mb-1 grid size-10 place-items-center rounded-xl">
            <ArrowRightLeft size={19} />
          </span>
          <DialogTitle>Transfer to another queue</DialogTitle>
          <DialogDescription>The customer goes back into the chosen queue with the full context. You’ll move to wrap-up.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2" role="radiogroup" aria-label="Destination queue">
          {loading ? <p className="text-muted-foreground text-sm">Loading queues…</p> : null}
          {!loading && queues.length === 0 && !error ? (
            <p className="text-muted-foreground text-sm">There is no other queue to transfer to. Create one under Oversight → Queues.</p>
          ) : null}
          {queues.map((queue) => (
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
              {selected === queue.id ? <Check size={15} className="text-brand" /> : null}
            </button>
          ))}
        </div>
        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button data-cy="transfer-confirm" disabled={!selected || busy} onClick={() => void transfer()}>
            {busy ? "Transferring…" : "Transfer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
