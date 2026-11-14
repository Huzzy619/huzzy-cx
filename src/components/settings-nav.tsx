"use client";

import {
  Building2,
  CreditCard,
  Headphones,
  Lock,
  MessageSquare,
  Phone,
  Plug,
  ScrollText,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const items = [
  { href: "/app/settings/organisation", label: "Organisation", icon: Building2 },
  { href: "/app/settings/team", label: "Team & roles", icon: Users },
  { href: "/app/settings/security", label: "Security", icon: Lock },
  { href: "/app/settings/contact-centres", label: "Contact centres", icon: Headphones },
  { href: "/app/settings/telephony", label: "Telephony", icon: Phone },
  { href: "/app/settings/messaging", label: "Messaging", icon: MessageSquare },
  { href: "/app/settings/integrations", label: "Integrations", icon: Plug },
  { href: "/app/settings/billing", label: "Billing", icon: CreditCard },
  { href: "/app/settings/compliance", label: "Compliance", icon: ScrollText },
];

export function SettingsNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Settings sections"
      className="flex flex-wrap gap-1 rounded-xl border bg-muted/40 p-1"
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-background/60",
            )}
          >
            <Icon size={15} /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
