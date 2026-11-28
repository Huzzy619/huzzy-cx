"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { SampleBanner, SampleOffer } from "@/components/activation/sample";
import { InteractionsTable } from "@/components/interactions-table";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { sampleSuperseded, showsSample, useOnboardingProfile } from "@/lib/activation";
import { useSessionStore } from "@/stores/session";

const VIEWS = [
  { key: "mine", label: "Mine", empty: "Nothing you’ve handled yet. Conversations you accept on the desk appear here." },
  { key: "all", label: "All", empty: "No conversations yet. They appear when a customer calls or messages a connected channel." },
  { key: "escalated", label: "Escalated", empty: "No conversations have been handed to a person yet." },
  { key: "simulations", label: "Simulations", empty: "No simulation tests yet. Run one from a voice agent’s Try it panel." },
] as const;

type ViewKey = (typeof VIEWS)[number]["key"];

/** Conversations (IA-31): one list for History and Activity, with saved views in the URL. */
export default function ConversationsPage() {
  return (
    <Suspense>
      <Conversations />
    </Suspense>
  );
}

function Conversations() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const persona = useSessionStore((state) => state.principal?.persona);
  const fallback: ViewKey = persona === "agent" ? "mine" : "all";
  const requested = params.get("view");
  const view: ViewKey = VIEWS.some((v) => v.key === requested) ? (requested as ViewKey) : fallback;
  const current = VIEWS.find((v) => v.key === view)!;
  // Sample mode is for owners and admins setting up (ACT-30); the profile is org-scoped.
  const canManage = persona === "owner" || persona === "admin";
  const { profile, reload } = useOnboardingProfile(canManage);
  const [tableKey, setTableKey] = useState(0);
  const refresh = () => {
    reload();
    setTableKey((n) => n + 1);
  };

  function choose(next: ViewKey) {
    const search = new URLSearchParams(params.toString());
    search.set("view", next);
    search.delete("page");
    router.replace(`${pathname}?${search.toString()}`, { scroll: false });
  }

  return (
    <main className="space-y-6">
      <PageHeader title="Conversations" description="Every call and chat, newest first." />
      {canManage && showsSample(profile) ? (
        <SampleBanner onRemoved={refresh} autoOff={sampleSuperseded(profile)} />
      ) : canManage && profile && profile.sample_count === 0 && !profile.has_real_conversations ? (
        <SampleOffer onEnabled={refresh} />
      ) : null}
      <div className="flex flex-wrap gap-1" role="group" aria-label="View">
        {VIEWS.map((option) => (
          <Button
            key={option.key}
            data-cy={`view-${option.key}`}
            size="sm"
            variant={view === option.key ? "default" : "outline"}
            aria-pressed={view === option.key}
            onClick={() => choose(option.key)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      <InteractionsTable key={`${view}-${tableKey}`} view={view} emptyTitle={`No ${current.label.toLowerCase()} conversations`} emptyDescription={current.empty} />
    </main>
  );
}
