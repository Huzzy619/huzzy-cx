"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { tenantApi, tenantPage, tenantPageWithTotal } from "@/lib/api";
import { DEVELOPER_ICON, settingsLinksFor } from "@/lib/settings-sections";
import { useSessionStore } from "@/stores/session";

type Section = { label: string; href: string; icon: React.ComponentType<{ size?: number }>; description: string };

const DESCRIPTIONS: Record<string, string> = {
  Organisation: "Name, country, time zone and billing contact.",
  Team: "Members, roles and invitations.",
  Security: "Password, two-factor and notification delivery.",
  "Contact centres": "Sites that group queues, numbers and agents.",
  Telephony: "SIP trunks, numbers and who answers them.",
  Messaging: "WhatsApp and other message channels.",
  Integrations: "Systems your agents can look things up in.",
  Billing: "Plan, seats, credits and payments.",
  Compliance: "Audit trail of security and operational events.",
  Developer: "API keys and webhooks.",
};

type Trunk = { did_records?: { voice_agent_version_id?: string | null; workflow_definition_id?: string | null }[] };
type Channel = { status: string };

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** The Settings hub (IA-22, SPACE-50): one card per section with a live status line. */
export default function SettingsHubPage() {
  const principal = useSessionStore((state) => state.principal);
  const persona = principal?.persona ?? "unrecognised";
  const links = settingsLinksFor(persona);
  const settings = links.filter((link) => link.group === "Settings");
  const developer = links.filter((link) => link.group === "Developer");
  const sections: Section[] = [
    ...settings.map((link) => ({ ...link, description: DESCRIPTIONS[link.label] ?? "" })),
    ...(developer.length
      ? [{ label: "Developer", href: developer[0].href, icon: DEVELOPER_ICON, description: DESCRIPTIONS.Developer }]
      : []),
  ];
  const [status, setStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    const allowed = new Set(sections.map((section) => section.label));
    const tasks: [string, () => Promise<string>][] = [
      ["Organisation", async () => `${principal?.organisationName ?? "Workspace"} · ${principal?.timeZone ?? "time zone not set"}`],
      ["Team", async () => plural((await tenantPageWithTotal("/organisations/me/users?page_size=1")).total, "member")],
      ["Security", async () => (principal?.mfaEnabled ? "Two-factor on" : "Two-factor off")],
      ["Contact centres", async () => plural((await tenantPageWithTotal("/contact-centres?page_size=1")).total, "centre")],
      [
        "Telephony",
        async () => {
          const trunks = await tenantPage<Trunk>("/telephony/trunks");
          const routed = trunks.flatMap((t) => t.did_records ?? []).filter((d) => d.voice_agent_version_id || d.workflow_definition_id).length;
          return trunks.length ? `${plural(trunks.length, "trunk")} · ${plural(routed, "number")} routed` : "No numbers connected";
        },
      ],
      [
        "Messaging",
        async () => {
          const active = (await tenantPage<Channel>("/messaging/channels")).filter((c) => c.status !== "disabled").length;
          return active ? plural(active, "channel") + " connected" : "Not connected";
        },
      ],
      [
        "Integrations",
        async () => {
          const total = (await tenantPageWithTotal("/integrations/sources?page_size=1")).total;
          return total ? plural(total, "source") : "No sources yet";
        },
      ],
      [
        "Billing",
        async () => {
          const credits = await tenantApi<{ balance: number }>("/billing/credits");
          return `${plural(credits.balance ?? 0, "credit")} available`;
        },
      ],
      ["Compliance", async () => plural((await tenantPageWithTotal("/audit/events?page_size=1")).total, "audit event")],
      ["Developer", async () => plural((await tenantPageWithTotal("/developers/api-keys?page_size=1")).total, "API key")],
    ];
    let cancelled = false;
    tasks
      .filter(([label]) => allowed.has(label))
      .forEach(([label, run]) => {
        run()
          .catch(() => "Couldn’t load status")
          .then((text) => {
            if (!cancelled) setStatus((current) => ({ ...current, [label]: text }));
          });
      });
    return () => {
      cancelled = true;
    };
    // Sections derive from persona; re-run when the signed-in principal changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [principal?.organisationId, persona]);

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Workspace configuration. Each card shows where that section stands." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {sections.map(({ label, href, icon: Icon, description }) => (
          <Link
            key={label}
            href={href}
            data-cy="settings-card"
            data-section={label}
            className="bg-card hover:bg-muted/40 group flex flex-col gap-3 rounded-xl border p-4 transition-colors"
          >
            <span className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2.5 font-semibold">
                <span className="bg-muted text-muted-foreground grid size-8 place-items-center rounded-lg">
                  <Icon size={16} />
                </span>
                {label}
              </span>
              <ArrowRight size={15} className="text-muted-foreground group-hover:text-foreground" />
            </span>
            <span className="text-muted-foreground text-sm">{description}</span>
            <span data-cy="settings-status" className="text-sm font-medium tabular-nums">
              {status[label] ?? "Checking…"}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
