"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { AgentControls } from "@/components/agent-controls";

const DeskRoom = dynamic(
  () => import("@/components/desk-room").then((mod) => mod.DeskRoom),
  { ssr: false },
);
import { PageHeader } from "@/components/page-header";
import { ToolCard, type ToolCardItem } from "@/components/tool-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type Offer = {
  id: string;
  interaction_id: string;
  from_number: string;
  customer_ref: string;
  status: string;
  is_simulation?: boolean;
};

type ScreenPop = {
  from_number: string;
  customer_ref: string;
  customer_verified: boolean;
  tools: { tool_name: string; status: string; summary: unknown }[];
};

type Join = {
  token: string;
  livekit_url: string;
  interaction_id?: string;
};

export default function DeskPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [pop, setPop] = useState<ScreenPop | null>(null);
  const [join, setJoin] = useState<Join | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  async function loadOffers() {
    setOffers(await tenantPage<Offer>("/workspace/offers"));
  }

  useEffect(() => {
    loadOffers().catch(() => setError("Could not load offers."));
    const timer = window.setInterval(() => {
      loadOffers().catch(() => null);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  async function accept(offer: Offer) {
    setError("");
    try {
      const result = await tenantApi<Join>(`/workspace/offers/${offer.id}/accept`, {
        method: "POST",
      });
      const screen = await tenantApi<ScreenPop>(
        `/workspace/interactions/${offer.interaction_id}/screen-pop`,
      );
      setPop(screen);
      if (result.token && result.livekit_url) {
        setJoin({ ...result, interaction_id: offer.interaction_id });
      }
      await loadOffers();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not accept the offer.");
    }
  }

  async function reject(offer: Offer) {
    await tenantApi(`/workspace/offers/${offer.id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason: "declined" }),
    });
    await loadOffers();
  }

  async function wrapUp() {
    if (!join?.interaction_id) return;
    await tenantApi(`/workspace/interactions/${join.interaction_id}/wrap-up`, {
      method: "POST",
      body: JSON.stringify({ code: "resolved", notes }),
    });
    setJoin(null);
    setPop(null);
    setNotes("");
  }

  const cards: ToolCardItem[] = (pop?.tools ?? []).map((tool, index) => ({
    id: `${tool.tool_name}-${index}`,
    tool_name: tool.tool_name,
    status: tool.status === "success" ? "succeeded" : tool.status === "requested" ? "pending" : "failed",
  }));

  return (
    <main className="space-y-6">
      <PageHeader
        title="Desk"
        description="Accept an offered call and join the room that is already open."
        actions={<AgentControls />}
      />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Offers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {offers.length === 0 ? <p className="text-muted-foreground text-sm">No offers.</p> : null}
            {offers.map((offer) => (
              <div key={offer.id} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">
                    {offer.from_number || offer.customer_ref || "Caller"}
                  </p>
                  {offer.is_simulation ? (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
                      Simulation
                    </span>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => void accept(offer)}>Accept</Button>
                  <Button size="sm" variant="outline" onClick={() => void reject(offer)}>Reject</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Call</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {pop ? (
              <p className="text-sm">
                {pop.customer_ref || pop.from_number} · {pop.customer_verified ? "Verified" : "Not verified"}
              </p>
            ) : (
              <p className="text-muted-foreground text-sm">Accept an offer to open the screen pop.</p>
            )}
            {cards.map((card) => (
              <ToolCard key={card.id} item={card} />
            ))}
            {join?.token && join.livekit_url ? (
              <DeskRoom
                url={join.livekit_url}
                token={join.token}
                onDisconnected={() => setJoin(null)}
              />
            ) : null}
            {join ? (
              <div className="space-y-2">
                <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Wrap-up notes" />
                <Button onClick={() => void wrapUp()}>Complete wrap-up</Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
