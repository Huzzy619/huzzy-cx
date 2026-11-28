import { Code2, KeyRound, Webhook, type LucideIcon } from "lucide-react";

import { personaAllows, type Persona } from "@/lib/persona";
import { SETTINGS_PAGES } from "@/lib/settings-pages";

export type SettingsLink = { label: string; href: string; icon: LucideIcon; group: "Settings" | "Developer" };

const DEVELOPER_PAGES: SettingsLink[] = [
  { label: "API keys", href: "/app/developer/api-keys", icon: KeyRound, group: "Developer" },
  { label: "Webhooks", href: "/app/developer/webhooks", icon: Webhook, group: "Developer" },
];

/** Settings and Developer pages this persona may open, in hub order (SPACE-50/51). */
export function settingsLinksFor(persona: Persona): SettingsLink[] {
  return [
    ...SETTINGS_PAGES.map((page) => ({ ...page, group: "Settings" as const })),
    ...DEVELOPER_PAGES,
  ].filter((link) => personaAllows(persona, link.href));
}

export const DEVELOPER_ICON = Code2;
