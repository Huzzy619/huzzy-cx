import { notFound, redirect } from "next/navigation";

const legacyRedirects: Record<string, string> = {
  queues: "/app/supervisor/queues",
  "voice-agents": "/app/designer/voice-agents",
  workflows: "/app/designer/workflows",
  campaigns: "/app/designer/campaigns",
  "financial-actions": "/app/supervisor/approvals",
};

export default async function LegacyRecordRedirect({ params }: { params: Promise<{ section: string; id: string }> }) {
  const { section, id } = await params;
  const base = legacyRedirects[section];
  if (!base) notFound();
  redirect(`${base}/${id}`);
}
