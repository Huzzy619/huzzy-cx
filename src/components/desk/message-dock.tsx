"use client";

import { Clock, FileText, Send, SquareCheck } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, tenantApi } from "@/lib/api";
import type { DeskConversation } from "@/lib/desk";
import { formatClock, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

function windowCopy(conversation: DeskConversation, now: number): { text: string; open: boolean } {
  if (!conversation.window_applies) return { text: "No reply window on this channel", open: true };
  if (!conversation.window_open || !conversation.window_expires_at) {
    return { text: "The 24-hour reply window has closed. Send an approved template to reopen the conversation.", open: false };
  }
  const left = Math.max(0, Math.floor((new Date(conversation.window_expires_at).getTime() - now) / 1000));
  if (left === 0) return { text: "The 24-hour reply window has closed. Send an approved template to reopen the conversation.", open: false };
  const hours = Math.floor(left / 3600);
  return {
    text: hours >= 1 ? `Reply window open until ${formatTime(conversation.window_expires_at)} (${hours}h left)` : `Reply window closes in ${formatClock(left)}`,
    open: true,
  };
}

/**
 * Zone 3 for messaging channels (S21 · SPACE-17): composer, templates and the 24-hour window.
 * No mute or hold. Free-form replies are blocked once the window closes; templates are offered.
 */
export function MessageDock({
  interactionId,
  conversation,
  now,
  who,
  onSent,
  onEvent,
  onEnd,
}: {
  interactionId: string;
  conversation: DeskConversation | null;
  now: number;
  who: string;
  onSent: () => void;
  onEvent: (text: string) => void;
  onEnd: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [template, setTemplate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const state = conversation ? windowCopy(conversation, now) : { text: "Loading the conversation…", open: false };
  const templates = conversation?.templates ?? [];

  async function send(payload: { body?: string; template_name?: string }) {
    setBusy(true);
    setError("");
    try {
      await tenantApi(`/interactions/${interactionId}/messages`, {
        method: "POST",
        body: JSON.stringify({ ...payload, idempotency_key: `desk-${interactionId}-${Date.now()}` }),
      });
      if (payload.body) setDraft("");
      if (payload.template_name) {
        onEvent(`Template “${payload.template_name}” sent`);
        setTemplate("");
      }
      onSent();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The message wasn’t sent. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      data-cy="desk-dock"
      role="region"
      aria-label="Message controls"
      className="bg-surface/95 sticky bottom-0 z-20 -mx-4 mt-4 space-y-2 border-t px-4 py-3 backdrop-blur md:-mx-6 md:px-6"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{who}</span>
        <span
          data-cy="window-indicator"
          data-open={state.open}
          className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1", state.open ? "text-muted-foreground" : "border-degraded/40 bg-degraded-bg text-degraded")}
        >
          <Clock size={13} aria-hidden /> {state.text}
        </span>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <Textarea
          data-cy="composer"
          aria-label="Reply"
          placeholder={state.open ? "Write a reply…" : "Free-form replies are blocked until the customer writes again."}
          value={draft}
          disabled={!state.open || busy}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && draft.trim()) {
              event.preventDefault();
              void send({ body: draft });
            }
          }}
          className="min-h-10 min-w-0 flex-1 resize-none"
          rows={1}
        />
        <Button data-cy="composer-send" size="lg" disabled={!state.open || busy || !draft.trim()} onClick={() => void send({ body: draft })}>
          <Send /> Send
        </Button>
        <Select value={template} onValueChange={setTemplate} disabled={busy || templates.length === 0}>
          <SelectTrigger data-cy="template-select" className="min-h-10 w-48" aria-label="Template">
            <FileText size={14} aria-hidden />
            <SelectValue placeholder={templates.length ? "Choose a template" : "No approved templates"} />
          </SelectTrigger>
          <SelectContent>
            {templates.map((row) => (
              <SelectItem key={row.id} value={row.name}>
                {row.name} · {row.locale}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button data-cy="template-send" size="lg" variant="outline" disabled={busy || !template} onClick={() => void send({ template_name: template })}>
          Send template
        </Button>
        <Button data-cy="dock-end" size="lg" variant="secondary" onClick={onEnd}>
          <SquareCheck /> Finish conversation
        </Button>
      </div>
      {error ? (
        <p data-cy="composer-error" role="alert" className="text-critical text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}
