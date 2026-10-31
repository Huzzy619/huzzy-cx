"use client";

import { Check, ClipboardCheck, Clock3 } from "lucide-react";
import { useEffect, useState } from "react";
import { Toast } from "@/components/action-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatClock } from "@/lib/format";
import { dispositions } from "@/lib/workspace-data";
import { cn } from "@/lib/utils";
import { useInteractionStore } from "@/stores/interaction";
import { usePresenceStore } from "@/stores/presence";

export function WrapUpDrawer() {
  const {
    acwOpen,
    acwSeconds,
    tickAcw,
    wrapUpDisposition,
    wrapUpSummary,
    setDisposition,
    setSummary,
    submitWrapUp,
  } = useInteractionStore();
  const setPresence = usePresenceStore((s) => s.setPresence);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!acwOpen) return;
    const timer = window.setInterval(() => tickAcw(), 1000);
    return () => window.clearInterval(timer);
  }, [acwOpen, tickAcw]);

  const pressure = acwSeconds >= 45;

  return (
    <>
      <Sheet
        open={acwOpen}
        onOpenChange={(open) => {
          if (!open && acwOpen) {
            /* stay open until submit — presence gate */
          }
        }}
      >
        <SheetContent
          side="right"
          className="w-full gap-0 sm:max-w-md"
          showCloseButton={false}
          aria-label="After call work"
        >
          <SheetHeader className="border-b border-border">
            <div className="flex items-start gap-3">
              <span className="bg-brand/10 text-brand grid size-10 place-items-center rounded-xl">
                <ClipboardCheck size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <SheetTitle>After-call work</SheetTitle>
                <SheetDescription>
                  Presence is held at “After call” until you finish.
                </SheetDescription>
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
                  pressure
                    ? "bg-amber-500/10 text-amber-700"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Clock3 size={13} /> {formatClock(acwSeconds)}
              </span>
            </div>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
            <div className="space-y-2">
              <Label htmlFor="acw-disposition">Disposition</Label>
              <Select
                value={wrapUpDisposition || undefined}
                onValueChange={setDisposition}
              >
                <SelectTrigger id="acw-disposition" className="w-full" aria-label="Disposition">
                  <SelectValue placeholder="Select a disposition…" />
                </SelectTrigger>
                <SelectContent>
                  {dispositions.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="acw-summary">Summary</Label>
              <Textarea
                id="acw-summary"
                aria-label="Wrap-up summary"
                rows={4}
                value={wrapUpSummary}
                onChange={(event) => setSummary(event.target.value)}
                placeholder="What happened and what's next?"
              />
            </div>

            <div className="bg-brand/5 text-muted-foreground flex gap-2 rounded-lg border border-brand/20 px-3 py-2 text-sm">
              <Check size={13} className="text-brand mt-0.5 shrink-0" />
              AI draft ready from the live transcript — review before saving.
            </div>

            {pressure && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
                Approaching the wrap-up target. Save to return to Available.
              </div>
            )}
          </div>

          <SheetFooter className="border-t border-border sm:flex-row sm:items-center sm:justify-between">
            <span className="text-muted-foreground text-xs">
              Saved locally in this preview only.
            </span>
            <Button
              variant="brand"
              disabled={!wrapUpDisposition}
              onClick={() => {
                submitWrapUp();
                setPresence("available");
                setToast("Wrap-up saved. Presence returned to Available.");
              }}
            >
              Save &amp; go available
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </>
  );
}
