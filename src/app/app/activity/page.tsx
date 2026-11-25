"use client";

import { InteractionsTable } from "@/components/interactions-table";
import { PageHeader } from "@/components/page-header";

export default function ActivityPage() {
  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Insights"
        title="Activity"
        description="Every call and chat across the organisation, newest first. Open one to see its summary, transcript and tool calls."
      />
      <InteractionsTable />
    </main>
  );
}
