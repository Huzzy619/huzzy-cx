"use client";

import { ArrowRightLeft, Building2, Check, UserRound, Waypoints } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { transferTargets } from "@/lib/workspace-data";
import { cn } from "@/lib/utils";

const typeIcon = { Queue: Waypoints, Supervisor: Building2, Agent: UserRound } as const;

export function TransferDialog({
  open,
  onClose,
  onComplete,
}: {
  open: boolean;
  onClose: () => void;
  onComplete: (target: string, warm: boolean) => void;
}) {
  const [warm, setWarm] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) {
      setSelected(null);
      setNote("");
      setWarm(true);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="sm:text-left">
          <span className="bg-brand/10 text-brand mb-2 grid size-10 place-items-center rounded-xl">
            <ArrowRightLeft size={19} />
          </span>
          <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            Transfer call
          </p>
          <DialogTitle id="transfer-title">Move this interaction</DialogTitle>
        </DialogHeader>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            className={cn(
              "rounded-xl border px-3 py-3 text-left transition-colors",
              warm ? "border-brand bg-brand/5" : "border-border hover:bg-muted/40",
            )}
            onClick={() => setWarm(true)}
          >
            <b className="block text-sm font-semibold">Warm transfer</b>
            <small className="text-muted-foreground">
              Brief the destination before you leave the call.
            </small>
          </button>
          <button
            type="button"
            className={cn(
              "rounded-xl border px-3 py-3 text-left transition-colors",
              !warm ? "border-brand bg-brand/5" : "border-border hover:bg-muted/40",
            )}
            onClick={() => setWarm(false)}
          >
            <b className="block text-sm font-semibold">Cold transfer</b>
            <small className="text-muted-foreground">
              Send the call straight through without a briefing.
            </small>
          </button>
        </div>

        <div className="max-h-48 space-y-2 overflow-y-auto">
          {transferTargets.map((target) => {
            const Icon = typeIcon[target.type];
            const isSelected = selected === target.name;
            return (
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                  isSelected ? "border-brand bg-brand/5" : "border-border hover:bg-muted/40",
                )}
                key={target.name}
                onClick={() => setSelected(target.name)}
              >
                <span className="bg-muted text-muted-foreground grid size-8 place-items-center rounded-lg">
                  <Icon size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-sm font-medium">{target.name}</b>
                  <small className="text-muted-foreground">
                    {target.type} · {target.detail}
                  </small>
                </span>
                {isSelected && <Check size={14} className="text-brand" />}
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <Label htmlFor="transfer-note">Handover note</Label>
          <Textarea
            id="transfer-note"
            aria-label="Handover note"
            onChange={(event) => setNote(event.target.value)}
            placeholder="Context for the receiving team…"
            rows={2}
            value={note}
          />
        </div>

        <div className="bg-muted/50 rounded-lg border border-border px-3 py-2 text-sm">
          <b className="font-medium">Preview only</b>
          <span className="text-muted-foreground">
            {" "}
            — no live call is re-routed, and no destination is contacted.
          </span>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="brand"
            disabled={!selected}
            onClick={() => selected && onComplete(selected, warm)}
          >
            {warm ? "Start warm transfer" : "Transfer now"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
