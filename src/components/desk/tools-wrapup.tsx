"use client";

import { useEffect, useRef, useState } from "react";

import { ToolCard, type ToolCardItem } from "@/components/tool-card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { loadDispositions, WRAP_UP_CODES, type ScreenPop } from "@/lib/desk";

const STATUS_MAP: Record<string, string> = { success: "succeeded", requested: "pending", pending: "pending" };

/** Zone 4: what the AI already did, then the wrap-up. Wrap-up survives call disconnect. */
export function ToolsAndWrapUp({
  pop,
  active,
  ended,
  code,
  notes,
  busy,
  error,
  onCode,
  onNotes,
  onConfirm,
}: {
  pop: ScreenPop | null;
  active: boolean;
  ended: boolean;
  code: string;
  notes: string;
  busy: boolean;
  error: string;
  onCode: (value: string) => void;
  onNotes: (value: string) => void;
  onConfirm: () => void;
}) {
  // Outcomes come from the workspace catalogue (INT-71); the built-in list is only a fallback.
  const [outcomes, setOutcomes] = useState<{ value: string; label: string }[]>(
    WRAP_UP_CODES.map((option) => ({ value: option.value, label: option.label })),
  );
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    loadDispositions()
      .then((rows) => {
        if (!cancelled && rows.length) setOutcomes(rows.map((row) => ({ value: row.code, label: row.label })));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [active]);
  const cards: ToolCardItem[] = (pop?.tools ?? []).map((tool, index) => ({
    id: `${tool.tool_name}-${index}`,
    tool_name: tool.tool_name,
    status: STATUS_MAP[tool.status] ?? "failed",
  }));
  const panelRef = useRef<HTMLDivElement>(null);

  // Focus the wrap-up panel when the call ends so Shift+Enter confirms.
  useEffect(() => {
    if (ended) panelRef.current?.focus();
  }, [ended]);

  return (
    <aside aria-label="Tools and wrap-up" className="space-y-4">
      <section data-cy="desk-tools" className="bg-card space-y-3 rounded-xl border p-4">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">What the AI already did</h2>
        {cards.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {active ? "The AI didn’t run any lookups or actions before handing over." : "Lookups and actions the AI ran appear here during a conversation."}
          </p>
        ) : (
          cards.map((card) => <ToolCard key={card.id} item={card} />)
        )}
      </section>

      <section
        ref={panelRef}
        tabIndex={-1}
        data-cy="desk-wrapup"
        aria-label="Wrap-up"
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.shiftKey && code && !busy) {
            event.preventDefault();
            onConfirm();
          }
        }}
        className="bg-card space-y-3 rounded-xl border p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">{ended ? "After-call wrap-up" : "Wrap-up"}</h2>
        {!active ? (
          <p className="text-muted-foreground text-sm">You’ll record the outcome here when a conversation finishes.</p>
        ) : (
          <>
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="wrap-up-code">
                Outcome
              </label>
              <Select value={code} onValueChange={onCode}>
                <SelectTrigger id="wrap-up-code" data-cy="wrap-up-code" className="w-full">
                  <SelectValue placeholder="Choose an outcome…" />
                </SelectTrigger>
                <SelectContent>
                  {outcomes.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="wrap-up-notes">
                Notes <span className="text-muted-foreground font-normal">(optional)</span>
              </label>
              <Textarea id="wrap-up-notes" data-cy="wrap-up-notes" rows={4} value={notes} onChange={(event) => onNotes(event.target.value)} placeholder="What was agreed, and anything the next person should know." />
            </div>
            {error ? (
              <p role="alert" className="text-sm text-critical">
                {error}
              </p>
            ) : null}
            <Button data-cy="wrap-up-submit" className="w-full" disabled={!code || busy} onClick={onConfirm}>
              {busy ? "Saving…" : "Confirm wrap-up"}
            </Button>
            <p className="text-muted-foreground text-center text-xs">
              <kbd className="rounded border px-1">Shift</kbd>+<kbd className="rounded border px-1">Enter</kbd> to confirm. You’ll be set to Available afterwards.
            </p>
          </>
        )}
      </section>
    </aside>
  );
}
