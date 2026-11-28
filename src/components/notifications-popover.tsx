"use client";

import Link from "next/link";
import { onReconnect, subscribe } from "@/lib/realtime";
import { toast } from "sonner";
import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { tenantApi, tenantPage } from "@/lib/api";

type InboxItem = {
  id: string;
  title: string;
  body: string;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
};

function approvalHref(item: InboxItem): string | null {
  const payload = item.payload || {};
  const requestId = payload.request_id ?? payload.action_request_id;
  if (typeof requestId === "string" && requestId.trim()) {
    return `/app/supervisor/approvals/${requestId.trim()}`;
  }
  return null;
}

export function NotificationsPopover() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<InboxItem[]>([]);
  const [loadError, setLoadError] = useState(false);

  // Reads sent but not yet confirmed: a refetch landing meanwhile must not undo them.
  const pendingReads = useRef(new Map<string, string>());
  // Loads can overlap (mount, open, live frames); only the newest may apply, so a slow older
  // response never overwrites a newer result or clears its error.
  const loadSeq = useRef(0);
  const load = useCallback(() => {
    const seq = ++loadSeq.current;
    tenantPage<InboxItem>("/notifications")
      .then((rows) => {
        if (seq !== loadSeq.current) return;
        setItems(rows.map((row) => (pendingReads.current.has(row.id) ? { ...row, read_at: pendingReads.current.get(row.id)! } : row)));
        setLoadError(false);
      })
      // A failed load is not an empty inbox (CMP-22).
      .catch(() => {
        if (seq === loadSeq.current) setLoadError(true);
      });
  }, []);

  // Count is live (RT-31): load once, then on every new in-app notification and after a reconnect.
  useEffect(() => {
    load();
    const off = subscribe("notification.toast", load);
    const offReconnect = onReconnect(load);
    return () => {
      off();
      offReconnect();
    };
  }, [load]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const unread = items.filter((item) => !item.read_at).length;

  /** Optimistic (INT-41): mark read at once; if the server refuses, put it back and say so. */
  async function markRead(item: InboxItem) {
    if (item.read_at) return;
    const setRead = (readAt: string | null) =>
      setItems((current) => current.map((row) => (row.id === item.id ? { ...row, read_at: readAt } : row)));
    const readAt = new Date().toISOString();
    pendingReads.current.set(item.id, readAt);
    setRead(readAt);
    try {
      await tenantApi(`/notifications/${item.id}/read`, { method: "POST" });
      pendingReads.current.delete(item.id);
    } catch {
      pendingReads.current.delete(item.id);
      setRead(null);
      toast.error("Couldn’t mark the notification as read. Try again.");
    }
  }

  /** Optimistic: clear the count at once; restore it if the server refuses. */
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

  async function openItem(item: InboxItem) {
    await markRead(item);
    const href = approvalHref(item);
    if (href) {
      setOpen(false);
      router.push(href);
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Notifications" className="relative">
          <Bell size={17} />
          {unread > 0 ? (
            <span
              data-cy="bell-count"
              aria-hidden="true"
              className="bg-brand text-on-brand absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-2xs font-semibold tabular-nums"
            >
              {unread > 99 ? "99+" : unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0" aria-label="Notifications">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <p className="text-sm font-semibold">Notifications</p>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="rounded-md font-medium">
              {unread} unread
            </Badge>
            {unread > 0 ? (
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => void markAllRead()}>
                Mark all read
              </Button>
            ) : null}
          </div>
        </div>
        <ul className="max-h-80 overflow-auto border-t">
          {loadError ? (
            <li data-cy="notifications-error" role="alert" className="text-critical px-3 py-6 text-sm">
              Couldn’t load notifications. Close and reopen to try again.
            </li>
          ) : items.length === 0 ? (
            <li className="text-muted-foreground px-3 py-6 text-sm">No notifications.</li>
          ) : (
            items.map((item) => {
              const href = approvalHref(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="hover:bg-muted/60 w-full px-3 py-2.5 text-left"
                    onClick={() => void openItem(item)}
                  >
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-muted-foreground text-xs">{item.body}</p>
                    {href ? (
                      <p className="text-brand-text mt-1 text-2xs font-medium">Open approval</p>
                    ) : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>
        <div className="border-t px-3 py-2 text-right">
          <Link href="/app/notifications" onClick={() => setOpen(false)} className="text-brand-text text-xs font-medium hover:underline">
            See all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
