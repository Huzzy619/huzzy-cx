"use client";

import { AlertTriangle, CheckCircle2, Info, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { PlanGate } from "@/components/console/plan-gate";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  createPortalSession,
  errorText,
  isPlanGated,
  getWebhookHealth,
  listWebhookEvents,
  relativeTime,
  type WebhookEventType,
  type WebhookHealth,
} from "@/lib/developer";

const REFRESH_MARGIN_SECONDS = 30;

export default function WebhooksPage() {
  const [health, setHealth] = useState<WebhookHealth | null>(null);
  const [events, setEvents] = useState<WebhookEventType[]>([]);
  const [portalUrl, setPortalUrl] = useState("");
  const [portalError, setPortalError] = useState("");
  const [loadingPortal, setLoadingPortal] = useState(true);
  const [expiresIn, setExpiresIn] = useState(0);

  const mintPortal = useCallback(async () => {
    setLoadingPortal(true);
    try {
      const session = await createPortalSession();
      setPortalUrl(session.url);
      setExpiresIn(session.expires_in_seconds);
      setPortalError("");
    } catch (err) {
      setPortalUrl("");
      setExpiresIn(0);
      setPortalError(errorText(err, "Could not open the webhook portal."));
    } finally {
      setLoadingPortal(false);
    }
  }, []);

  useEffect(() => {
    void getWebhookHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
    void listWebhookEvents()
      .then(setEvents)
      .catch(() => setEvents([]));
    void mintPortal();
  }, [mintPortal]);

  // Re-mint the short-lived portal session shortly before it expires.
  useEffect(() => {
    if (!portalUrl || expiresIn <= 0) return;
    const delay = Math.max(expiresIn - REFRESH_MARGIN_SECONDS, 10) * 1000;
    const timer = window.setTimeout(() => void mintPortal(), delay);
    return () => window.clearTimeout(timer);
  }, [portalUrl, expiresIn, mintPortal]);

  const groups = Array.from(new Set(events.map((event) => event.group)));
  const notConfigured = health ? !health.configured : false;

  return (
    <main className="space-y-6">
      <PageHeader
        title="Webhooks"
        description="Manage endpoints, delivery attempts and replays. Signed with Standard Webhooks."
        actions={
          <Button variant="outline" onClick={() => void mintPortal()} disabled={loadingPortal || isPlanGated(portalError)}>
            <RefreshCw size={13} /> Reload portal
          </Button>
        }
      />

      <HealthBanner health={health} />

      {notConfigured ? (
        <div className="flex items-start gap-2 rounded-xl border px-4 py-3 text-sm">
          <Info size={14} className="mt-0.5 shrink-0" />
          Webhook delivery is not set up for this deployment yet. Ask an administrator to set
          SVIX_AUTH_TOKEN, then reload this page.
        </div>
      ) : null}

      {isPlanGated(portalError) ? (
        <PlanGate
          title="Webhooks aren’t available on your current plan"
          description="Your workspace’s plan doesn’t currently include webhook delivery. Compare plans to see what’s included."
          ctaLabel="See plans"
        />
      ) : null}

      <Card className="gap-0 overflow-hidden py-0" hidden={isPlanGated(portalError)}>
        {portalError ? (
          <CardContent className="space-y-1 px-4 py-6 text-sm">
            <p role="alert" className="text-red-600">{portalError}</p>
          </CardContent>
        ) : portalUrl ? (
          <iframe
            title="Webhook portal"
            src={portalUrl}
            className="h-[720px] w-full border-0"
            allow="clipboard-write"
            referrerPolicy="no-referrer"
          />
        ) : (
          <CardContent className="text-muted-foreground px-4 py-6 text-sm">
            Opening the webhook portal…
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Event catalog</CardTitle>
          <CardDescription>
            Events you can subscribe an endpoint to. Every message carries an idempotency key
            equal to its event id.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {events.length === 0 ? (
            <p className="text-muted-foreground text-sm">No events available.</p>
          ) : (
            groups.map((group) => (
              <div key={group} className="space-y-1.5">
                <p className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
                  {group}
                </p>
                <ul className="divide-y rounded-lg border">
                  {events
                    .filter((event) => event.group === group)
                    .map((event) => (
                      <li
                        key={event.name}
                        className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2"
                      >
                        <code className="font-mono text-xs">{event.name}</code>
                        <span className="text-muted-foreground text-xs">
                          {event.description}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </main>
  );
}

function HealthBanner({ health }: { health: WebhookHealth | null }) {
  if (!health || !health.configured) return null;

  if (health.status === "healthy") {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-300/60 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
        <CheckCircle2 size={14} /> Webhook delivery is healthy.
        <Badge variant="outline" className="ml-auto">
          Last failure {relativeTime(health.last_failure_at)}
        </Badge>
      </div>
    );
  }

  const disabled = health.status === "disabled";
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-900 dark:text-red-200"
    >
      <AlertTriangle size={14} className="mt-0.5 shrink-0" />
      <div className="space-y-0.5">
        <p className="font-medium">
          {disabled
            ? "An endpoint was disabled after repeated delivery failures."
            : "Some webhook deliveries are failing."}
        </p>
        <p className="text-xs">
          {health.last_message || "Check the endpoint in the portal below, then retry the failed messages."}
          {health.last_failure_at ? ` Last failure ${relativeTime(health.last_failure_at)}.` : ""}
        </p>
      </div>
    </div>
  );
}
