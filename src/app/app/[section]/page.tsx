import { notFound, redirect } from "next/navigation";

const legacyRedirects: Record<string, string> = {
  inbox: "/app/workspace/omnichannel",
  queues: "/app/supervisor/queues",
  workforce: "/app/supervisor/agents",
  approvals: "/app/supervisor/approvals",
  audit: "/app/settings/compliance",
  settings: "/app/settings/organisation",
  "voice-agents": "/app/designer/voice-agents",
  workflows: "/app/designer/workflows",
  campaigns: "/app/designer/campaigns",
};

export default async function LegacySectionRedirect({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const target = legacyRedirects[section];
  if (!target) notFound();
  redirect(target);
}
