"use client";

import { AgentControls } from "@/components/agent-controls";
import { useSessionStore } from "@/stores/session";
import { DeskCanvas } from "@/components/desk/desk-canvas";
import { PageHeader } from "@/components/page-header";

export default function DeskPage() {
  const persona = useSessionStore((state) => state.principal?.persona);
  // Desk personas set presence in the header (INT-50); others see why they can't take offers here.
  const showControls = persona !== "agent" && persona !== "supervisor";
  return (
    <main>
      {/* Workspace page (SPACE-06): a one-line desk bar, not a prose header above the work. */}
      <PageHeader
        className="mb-3"
        title="Escalation desk"
        actions={showControls ? <AgentControls /> : undefined}
      />
      <DeskCanvas />
    </main>
  );
}
