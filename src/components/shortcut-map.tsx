"use client";

import { apiReferenceUrl, docsUrl } from "@/lib/docs";
import { ArrowUpRight } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export type GoTarget = { key: string; label: string; href: string };

/** `G` then a letter (INT-03). Only targets the persona may open are offered. */
export const GO_TARGETS: GoTarget[] = [
  { key: "o", label: "Overview", href: "/app" },
  { key: "d", label: "Escalation desk", href: "/app/workspace/omnichannel" },
  { key: "c", label: "Conversations", href: "/app/interactions" },
  { key: "r", label: "Reports", href: "/app/reports" },
  { key: "a", label: "Voice agents", href: "/app/designer/voice-agents" },
  { key: "w", label: "Workflows", href: "/app/designer/workflows" },
  { key: "s", label: "Settings", href: "/app/settings" },
];

const GLOBAL = [
  { keys: ["⌘", "K"], label: "Search pages, settings and actions" },
  { keys: ["?"], label: "Show this map" },
  { keys: ["["], label: "Collapse or expand the sidebar" },
  { keys: ["/"], label: "Search the list on this page" },
];

const DESK = [
  { keys: ["Shift", "A"], label: "Accept the first offer" },
  { keys: ["Shift", "D"], label: "Decline the first offer" },
  { keys: ["Shift", "M"], label: "Mute or unmute" },
  { keys: ["Shift", "T"], label: "Transfer" },
  { keys: ["Shift", "E"], label: "End the call" },
  { keys: ["Shift", "Enter"], label: "Confirm wrap-up" },
  { keys: ["Esc"], label: "Close menus (never declines an offer)" },
];

function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="flex shrink-0 gap-1">
      {keys.map((key) => (
        <kbd key={key} className="bg-muted text-muted-foreground rounded border px-1.5 py-0.5 font-mono text-2xs">
          {key}
        </kbd>
      ))}
    </span>
  );
}

function Section({ title, rows }: { title: string; rows: { keys: string[]; label: string }[] }) {
  return (
    <section className="space-y-2">
      <h3 className="text-muted-foreground text-2xs font-semibold tracking-wide uppercase">{title}</h3>
      <ul className="space-y-1.5">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-3 text-sm">
            <span>{row.label}</span>
            <Keys keys={row.keys} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Help → docs (SPACE-03, ACT-54). Links follow NEXT_PUBLIC_DOCS_URL once Mintlify is connected. */
const HELP_LINKS = [
  { label: "Documentation", href: () => docsUrl() },
  { label: "Quickstart", href: () => docsUrl("getting-started") },
  { label: "API reference", href: () => apiReferenceUrl() },
  { label: "Webhooks", href: () => docsUrl("api/webhooks") },
  { label: "Telephony and BYOC", href: () => docsUrl("voice") },
];

/** The keyboard map and help links (INT-02, SPACE-03). */
export function ShortcutMap({
  open,
  onOpenChange,
  goTargets,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goTargets: GoTarget[];
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-cy="shortcut-map" className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Shortcuts are ignored while you are typing in a field.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 sm:grid-cols-2">
          <Section title="Anywhere" rows={GLOBAL} />
          <Section title="Go to" rows={goTargets.map((target) => ({ keys: ["G", target.key.toUpperCase()], label: `Go to ${target.label}` }))} />
          <Section title="Escalation desk" rows={DESK} />
        </div>
        <nav aria-label="Help" data-cy="help-docs" className="space-y-2 border-t pt-4">
          <p className="text-sm font-semibold">Help</p>
          <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
            {HELP_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href()}
                  target="_blank"
                  rel="noreferrer"
                  data-cy="help-doc-link"
                  className="text-brand-text inline-flex items-center gap-1 font-medium hover:underline"
                >
                  {link.label} <ArrowUpRight size={14} />
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </DialogContent>
    </Dialog>
  );
}
