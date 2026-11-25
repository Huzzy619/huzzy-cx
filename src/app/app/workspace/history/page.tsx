"use client";

import { InteractionsTable } from "@/components/interactions-table";
import { PageHeader } from "@/components/page-header";

export default function HistoryPage() {
  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Escalation"
        title="History"
        description="Interactions recorded for this organisation, newest first."
      />
      <InteractionsTable />
    </main>
  );
}
