"use client";

import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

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

  useEffect(() => {
    if (!open) return;
    tenantPage<InboxItem>("/notifications")
      .then(setItems)
      .catch(() => setItems([]));
  }, [open]);

  const unread = items.filter((item) => !item.read_at).length;

  async function markRead(item: InboxItem) {
    if (item.read_at) return;
    await tenantApi(`/notifications/${item.id}/read`, { method: "POST" }).catch(() => null);
    setItems((current) =>
      current.map((row) => (row.id === item.id ? { ...row, read_at: new Date().toISOString() } : row)),
    );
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
            <span className="bg-brand absolute top-1.5 right-1.5 size-1.5 rounded-full" />
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0" aria-label="Notifications">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <p className="text-sm font-semibold">Notifications</p>
          <Badge variant="secondary" className="rounded-md font-medium">
            {unread} unread
          </Badge>
        </div>
        <ul className="max-h-80 overflow-auto border-t">
          {items.length === 0 ? (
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
                      <p className="text-brand mt-1 text-[11px] font-medium">Open approval</p>
                    ) : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
