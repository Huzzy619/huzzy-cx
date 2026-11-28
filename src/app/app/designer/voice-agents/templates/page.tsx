"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { TemplateCatalogue } from "@/components/activation/template-catalogue";
import { PageHeader } from "@/components/page-header";

/** Template catalogue (ACT-10/11): pick one, then talk to it in the studio's Try it panel. */
export default function VoiceAgentTemplatesPage() {
  return (
    <Suspense>
      <Templates />
    </Suspense>
  );
}

function Templates() {
  const params = useSearchParams();
  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Build & manage"
        title="Start from a template"
        description="Each template has a prompt, a greeting, tools that already exist in Kora, an escalation path and five starter test scenarios. Tools marked Mock data return made-up results until you replace or confirm them."
      />
      <TemplateCatalogue highlight={params.get("highlight") ?? undefined} />
    </main>
  );
}
