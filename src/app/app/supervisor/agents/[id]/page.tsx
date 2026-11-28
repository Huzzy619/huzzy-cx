"use client";

import { enumLabel } from "@/lib/labels";
import { ArrowLeft, UserRoundCog } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError, tenantApi } from "@/lib/api";

type Agent = {
  id: string;
  membership_id: string;
  team_id: string | null;
  status: string;
  preferred_delivery: string;
  max_concurrent_voice: number;
  full_name?: string;
  email?: string;
};

export default function AgentDetailPage() {
  const params = useParams<{ id: string }>();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    tenantApi<Agent>(`/workforce/agents/${params.id}`)
      .then((row) => {
        setAgent(row);
        setError("");
      })
      .catch((caught) => {
        setAgent(null);
        setError(
          caught instanceof ApiError && caught.status === 404
            ? "Agent not found."
            : "Could not load agent.",
        );
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  return (
    <main className="space-y-6">
      <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 w-fit" asChild>
        <Link href="/app/supervisor/agents">
          <ArrowLeft size={14} /> Back to agent roster
        </Link>
      </Button>

      {loading ? (
        <p className="text-muted-foreground text-sm">Loading…</p>
      ) : error || !agent ? (
        <PageHeader title="Agent not found" description={error || "This agent is not in your workspace."} />
      ) : (
        <>
          <PageHeader
            title={agent.full_name || "Agent"}
            description={agent.email || agent.membership_id}
            actions={<Badge variant="outline">{enumLabel("agentStatus", agent.status)}</Badge>}
          />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <UserRoundCog size={16} /> Desk profile
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <span className="text-muted-foreground">Status</span>
                <p className="font-medium">{enumLabel("agentStatus", agent.status)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Preferred delivery</span>
                <p className="font-medium">{enumLabel("delivery", agent.preferred_delivery)}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Voice capacity</span>
                <p className="font-medium">{agent.max_concurrent_voice}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Team</span>
                <p className="font-medium">{agent.team_id || "Unassigned"}</p>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </main>
  );
}
