import {
  Building2,
  CreditCard,
  Headphones,
  Lock,
  MessageSquare,
  Network,
  Plug,
  Scale,
  Users,
  type LucideIcon,
} from "lucide-react";

/** The one list of Settings pages. The console sidebar is the only navigation for them. */
export const SETTINGS_PAGES: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/app/settings/organisation", label: "Organisation", icon: Building2 },
  { href: "/app/settings/team", label: "Team", icon: Users },
  { href: "/app/settings/security", label: "Security", icon: Lock },
  { href: "/app/settings/contact-centres", label: "Contact centres", icon: Headphones },
  { href: "/app/settings/telephony", label: "Telephony", icon: Network },
  { href: "/app/settings/messaging", label: "Messaging", icon: MessageSquare },
  { href: "/app/settings/integrations", label: "Integrations", icon: Plug },
  { href: "/app/settings/billing", label: "Billing", icon: CreditCard },
  { href: "/app/settings/compliance", label: "Compliance", icon: Scale },
];
