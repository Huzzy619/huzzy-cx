"use client";

import { Phone } from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/format";
import type { InteractionContext, Offer } from "@/lib/desk";

/** Non-blocking offer list (never a modal). Escape does nothing; declining is always explicit. */
export function OfferList({
  offers,
  error,
  names,
  contexts,
  busy,
  onAccept,
  onDecline,
}: {
  offers: Offer[];
  error: string;
  names: Map<string, string>;
  contexts: Map<string, InteractionContext>;
  busy: boolean;
  onAccept: (offer: Offer) => void;
  onDecline: (offer: Offer) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section data-cy="desk-offers" aria-label="Incoming offers" className="rounded-2xl border bg-card">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="text-sm font-semibold">Offers</h2>
        {offers.length ? (
          <span className="text-muted-foreground text-xs">
            <kbd className="rounded border px-1">Shift</kbd>+<kbd className="rounded border px-1">A</kbd> accept ·{" "}
            <kbd className="rounded border px-1">Shift</kbd>+<kbd className="rounded border px-1">D</kbd> decline
          </span>
        ) : null}
      </header>
      <div className="divide-y">
        {error ? (
          <p role="alert" className="px-4 py-4 text-sm text-amber-800 dark:text-amber-300">
            {error}
          </p>
        ) : offers.length === 0 ? (
          <p className="text-muted-foreground px-4 py-4 text-sm">
            No one is waiting. New escalations appear here automatically. Set your status to Available to receive them.
          </p>
        ) : (
          offers.map((offer) => {
            const context = contexts.get(offer.interaction_id);
            const waited = offer.created_at ? Math.max(0, Math.floor((now - new Date(offer.created_at).getTime()) / 1000)) : null;
            const queue = offer.queue_id ? names.get(offer.queue_id) : undefined;
            return (
              <div key={offer.id} data-cy="desk-offer" className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-full">
                  <Phone size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-sm font-medium">
                    {context?.customer?.display_name || offer.customer_ref || offer.from_number || "Caller"}
                    {offer.is_simulation ? <Badge variant="secondary">Simulation</Badge> : null}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {[queue, offer.from_number, waited != null ? `waited ${formatClock(waited)}` : null].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button data-cy="offer-accept" size="sm" disabled={busy} onClick={() => onAccept(offer)}>
                    Accept
                  </Button>
                  <Button data-cy="offer-reject" size="sm" variant="outline" disabled={busy} onClick={() => onDecline(offer)}>
                    Decline
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
