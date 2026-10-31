"use client";

import { CheckCircle2, Clock3, ShieldAlert, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const notifications = [
  {
    id: "n1",
    icon: ShieldAlert,
    tone: "alert",
    title: "High-risk action pending",
    detail: "Refund ₦45,000 for TRX-9921",
    href: "/app/supervisor/approvals/fa-1092",
    time: "2 min ago",
  },
  {
    id: "n2",
    icon: CheckCircle2,
    tone: "success",
    title: "Campaign completed",
    detail: "Card activation · 380 customers reached",
    href: "/app/designer/campaigns/card-activation",
    time: "18 min ago",
  },
  {
    id: "n3",
    icon: Sparkles,
    tone: "info",
    title: "Workflow published",
    detail: "Payment date support · v2.4",
    href: "/app/designer/workflows/payment-date-support",
    time: "1 hr ago",
  },
] as const;

const toneClass: Record<(typeof notifications)[number]["tone"], string> = {
  alert: "bg-destructive/10 text-destructive",
  success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  info: "bg-brand/10 text-brand",
};

export function NotificationsPopover() {
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(false);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setRead(true);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Notifications"
          className="relative"
        >
          <ShieldAlert size={17} />
          {!read ? (
            <span className="bg-brand absolute top-1.5 right-1.5 size-1.5 rounded-full" />
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0" aria-label="Notifications">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <p className="text-sm font-semibold">Notifications</p>
          <Badge variant="secondary" className="rounded-md font-medium">
            {notifications.length} new
          </Badge>
        </div>
        <Separator />
        <div className="max-h-72 overflow-y-auto py-1">
          {notifications.map(({ id, icon: Icon, tone, title, detail, href, time }) => (
            <Link
              key={id}
              href={href}
              onClick={() => setOpen(false)}
              className="hover:bg-accent flex items-start gap-2.5 px-3 py-2.5 transition-colors"
            >
              <span
                className={cn(
                  "mt-0.5 grid size-7 shrink-0 place-items-center rounded-md",
                  toneClass[tone],
                )}
              >
                <Icon size={15} />
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block text-sm font-semibold leading-snug">{title}</span>
                <span className="text-muted-foreground block text-xs leading-snug">
                  {detail}
                </span>
                <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
                  <Clock3 size={11} /> {time}
                </span>
              </span>
            </Link>
          ))}
        </div>
        <Separator />
        <p className="text-muted-foreground px-3 py-2 text-[11px] leading-snug">
          Illustrative notifications · no live event feed is connected.
        </p>
      </PopoverContent>
    </Popover>
  );
}
