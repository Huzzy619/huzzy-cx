"use client";

import { AgentControls } from "@/components/agent-controls";
import { DeskCanvas } from "@/components/desk/desk-canvas";
import { PageHeader } from "@/components/page-header";

export default function DeskPage() {
  return (
    <main>
      <PageHeader
        eyebrow="Escalation"
        title="Escalation desk"
        description="When an AI agent hands a conversation to a person, it appears as an offer. Accept it to see who’s calling and what the AI already did, then wrap up when you’re done."
        actions={<AgentControls />}
      />
      <DeskCanvas />
    </main>
  );
}
