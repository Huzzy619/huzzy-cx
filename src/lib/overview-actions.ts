import type { Persona } from "@/lib/persona";

export type OverviewAction = { label: string; href: string };

/**
 * Overview primary/secondary action per persona (design: persona_ia.md IA-50…56).
 * Links only to routes the persona may open; the owner's "biggest fleet issue" CTA (IA-51) arrives with S28.
 */
const ACTIONS: Record<Persona, { primary: OverviewAction; secondary?: OverviewAction }> = {
  owner: {
    primary: { label: "New voice agent", href: "/app/designer/voice-agents" },
    secondary: { label: "Open settings", href: "/app/settings" },
  },
  agent: {
    primary: { label: "Go to escalation desk", href: "/app/workspace/omnichannel" },
    secondary: { label: "My conversations", href: "/app/interactions?view=mine" },
  },
  supervisor: {
    primary: { label: "Open floor", href: "/app/supervisor" },
    secondary: { label: "Review approvals", href: "/app/supervisor/approvals" },
  },
  admin: {
    primary: { label: "Invite team", href: "/app/settings/team" },
    secondary: { label: "Open settings", href: "/app/settings" },
  },
  finance: {
    primary: { label: "Open billing", href: "/app/settings/billing" },
  },
  designer: {
    primary: { label: "New voice agent", href: "/app/designer/voice-agents" },
    secondary: { label: "Open workflows", href: "/app/designer/workflows" },
  },
  unrecognised: {
    primary: { label: "Open my profile", href: "/app/profile" },
  },
  developer: {
    primary: { label: "Create API key", href: "/app/developer/api-keys" },
    secondary: { label: "Open webhooks", href: "/app/developer/webhooks" },
  },
};

export function overviewActions(persona: Persona) {
  return ACTIONS[persona];
}
