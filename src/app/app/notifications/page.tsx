"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/console/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { tenantApi, tenantPage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { onReconnect, subscribe } from "@/lib/realtime";

type InboxItem = { id: string; title: string; body: string; read_at: string | null; created_at: string };

/** Notification history (RT-30): unread and all, newest first, live. */
export default function NotificationsPage() {
  const [items, setItems] = useState<InboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [view, setView] = useState<"unread" | "all">("all");

  const load = useCallback(() => {
    tenantPage<InboxItem>("/notifications")
      .then((rows) => {
        setItems(rows);
        setError(false);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    const off = subscribe("notification.toast", load);
    const offReconnect = onReconnect(load);
    return () => {
      off();
      offReconnect();
    };
  }, [load]);

  async function markAllRead() {
    const before = items;
    const now = new Date().toISOString();
    setItems((current) => current.map((row) => (row.read_at ? row : { ...row, read_at: now })));
    try {
      await tenantApi("/notifications/read-all", { method: "POST" });
    } catch {
      setItems(before);
      toast.error("Couldn’t mark notifications as read. Try again.");
    }
  }

  const shown = view === "unread" ? items.filter((item) => !item.read_at) : items;
  const unread = items.filter((item) => !item.read_at).length;

  return (
    <main className="space-y-6">
      <PageHeader
        title="Notifications"
        actions={
          unread ? (
            <Button variant="outline" size="sm" onClick={() => void markAllRead()}>
              Mark all read
            </Button>
          ) : undefined
        }
      />
      <div className="flex gap-1" role="group" aria-label="View">
        {(["all", "unread"] as const).map((key) => (
          <Button key={key} size="sm" variant={view === key ? "default" : "outline"} aria-pressed={view === key} onClick={() => setView(key)}>
            {key === "all" ? "All" : `Unread (${unread})`}
          </Button>
        ))}
      </div>
      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : error ? (
        <p role="alert" className="text-critical text-sm">Couldn’t load notifications. Refresh to try again.</p>
      ) : shown.length === 0 ? (
        <EmptyState title={view === "unread" ? "You’re all caught up" : "No notifications yet"} description="Approvals, alerts and publishes that need you appear here." />
      ) : (
        <ul className="bg-card divide-y rounded-xl border">
          {shown.map((item) => (
            <li key={item.id} data-cy="notification-row" className="flex items-start gap-3 px-4 py-3">
              <span className={item.read_at ? "mt-1.5 size-2 shrink-0" : "bg-brand mt-1.5 size-2 shrink-0 rounded-full"} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{item.title}</span>
                {item.body ? <span className="text-muted-foreground block text-sm">{item.body}</span> : null}
              </span>
              <span className="text-muted-foreground shrink-0 text-xs">{formatDateTime(item.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
