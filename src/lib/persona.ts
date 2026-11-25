import {
  Activity,
  BarChart3,
  Boxes,
  Building2,
  Code2,
  CreditCard,
  FlaskConical,
  Headphones,
  HeartPulse,
  History,
  Inbox,
  KeyRound,
  ListTodo,
  Lock,
  Megaphone,
  MessageSquare,
  Network,
  Plug,
  Radio,
  Scale,
  ScrollText,
  Settings2,
  ShieldCheck,
  UserRound,
  Users,
  Webhook,
  Workflow,
  type LucideIcon,
} from "lucide-react";

import { SETTINGS_PAGES } from "@/lib/settings-pages";

export type Persona =
  | "owner"
  | "agent"
  | "supervisor"
  | "designer"
  | "developer"
  | "admin"
  | "finance";

export interface PersonaMeta {
  id: Persona;
  label: string;
  role: string;
  description: string;
}

export const personas: PersonaMeta[] = [
  { id: "owner", label: "Workspace Owner", role: "Ada K.", description: "Full access to every page, no restrictions" },
  { id: "agent", label: "Escalation agent", role: "Ibrahim A.", description: "Takeover desk, softphone, wrap-ups" },
  { id: "supervisor", label: "Supervisor & QA", role: "Amaka N.", description: "Escalation queues, interventions, QA, approvals" },
  { id: "designer", label: "CX Designer", role: "Tolu B.", description: "Voice agents, workflows, campaigns" },
  { id: "developer", label: "Developer", role: "Chidi O.", description: "API keys, webhooks, traces" },
  { id: "admin", label: "Org Admin", role: "Alex M.", description: "Organisation settings and billing oversight" },
  { id: "finance", label: "Finance approver", role: "Finance", description: "Billing and payment reconciliation" },
];

export const personaLanding: Record<Persona, string> = {
  owner: "/app",
  agent: "/app/workspace/omnichannel",
  supervisor: "/app/supervisor/queues",
  designer: "/app/designer/voice-agents",
  developer: "/app/developer/webhooks",
  admin: "/app/settings/organisation",
  finance: "/app/settings/billing",
};

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  count?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

const overviewItem: NavItem = { label: "Overview", href: "/app", icon: Boxes };

export const navByPersona: Record<Persona, NavGroup[]> = {
  owner: [
    { title: "OVERVIEW", items: [overviewItem] },
    {
      title: "BUILD & MANAGE",
      items: [
        { label: "Voice agents", href: "/app/designer/voice-agents", icon: Headphones },
        { label: "Workflows", href: "/app/designer/workflows", icon: Workflow },
        { label: "Campaigns", href: "/app/designer/campaigns", icon: Megaphone },
      ],
    },
    {
      title: "ESCALATION",
      items: [
        { label: "Escalation desk", href: "/app/workspace/omnichannel", icon: Inbox },
        { label: "History", href: "/app/workspace/history", icon: History },
        { label: "Performance", href: "/app/workspace/performance", icon: BarChart3 },
        { label: "Customers", href: "/app/customers", icon: Users },
      ],
    },
    {
      title: "OVERSIGHT",
      items: [
        { label: "Queues", href: "/app/supervisor/queues", icon: ListTodo },
        { label: "Agents", href: "/app/supervisor/agents", icon: UserRound },
        { label: "Quality reviews", href: "/app/supervisor/qa-studio", icon: Radio },
        { label: "Approvals", href: "/app/supervisor/approvals", icon: ShieldCheck },
      ],
    },
    {
      title: "PLATFORM",
      items: [
        { label: "API keys", href: "/app/developer/api-keys", icon: KeyRound },
        { label: "Webhooks", href: "/app/developer/webhooks", icon: Webhook },
      ],
    },
    {
      title: "SETTINGS",
      items: SETTINGS_PAGES.map(({ label, href, icon }) => ({ label, href, icon })),
    },
    {
      title: "INSIGHTS",
      items: [
        { label: "Activity", href: "/app/activity", icon: Activity },
        { label: "Reports", href: "/app/reports", icon: BarChart3 },
      ],
    },
  ],
  agent: [
    { title: "OVERVIEW", items: [overviewItem] },
    {
      title: "ESCALATION",
      items: [
        { label: "Escalation desk", href: "/app/workspace/omnichannel", icon: Inbox },
        { label: "History", href: "/app/workspace/history", icon: History },
        { label: "Performance", href: "/app/workspace/performance", icon: BarChart3 },
        { label: "Customers", href: "/app/customers", icon: Users },
      ],
    },
  ],
  supervisor: [
    { title: "OVERVIEW", items: [overviewItem] },
    {
      title: "OVERSIGHT",
      items: [
        { label: "Queues", href: "/app/supervisor/queues", icon: ListTodo },
        { label: "Agents", href: "/app/supervisor/agents", icon: UserRound },
        { label: "Quality reviews", href: "/app/supervisor/qa-studio", icon: Radio },
        { label: "Approvals", href: "/app/supervisor/approvals", icon: ShieldCheck },
        { label: "Customers", href: "/app/customers", icon: Users },
      ],
    },
    {
      title: "INSIGHTS",
      items: [
        { label: "Activity", href: "/app/activity", icon: Activity },
        { label: "Reports", href: "/app/reports", icon: BarChart3 },
      ],
    },
  ],
  designer: [
    { title: "OVERVIEW", items: [overviewItem] },
    {
      title: "BUILD & MANAGE",
      items: [
        { label: "Voice agents", href: "/app/designer/voice-agents", icon: Headphones },
        { label: "Workflows", href: "/app/designer/workflows", icon: Workflow },
        { label: "Campaigns", href: "/app/designer/campaigns", icon: Megaphone },
      ],
    },
    {
      title: "INSIGHTS",
      items: [
        { label: "Activity", href: "/app/activity", icon: Activity },
        { label: "Customers", href: "/app/customers", icon: Users },
      ],
    },
  ],
  developer: [
    { title: "OVERVIEW", items: [overviewItem] },
    {
      title: "PLATFORM",
      items: [
        { label: "API keys", href: "/app/developer/api-keys", icon: KeyRound },
        { label: "Webhooks", href: "/app/developer/webhooks", icon: Webhook },
      ],
    },
    {
      title: "INSIGHTS",
      items: [
        { label: "Activity", href: "/app/activity", icon: Activity },
        { label: "Reports", href: "/app/reports", icon: BarChart3 },
      ],
    },
  ],
  admin: [
    { title: "OVERVIEW", items: [overviewItem] },
    {
      title: "SETTINGS",
      items: SETTINGS_PAGES.map(({ label, href, icon }) => ({ label, href, icon })),
    },
    {
      title: "INSIGHTS",
      items: [
        { label: "Activity", href: "/app/activity", icon: Activity },
        { label: "Reports", href: "/app/reports", icon: BarChart3 },
      ],
    },
  ],
  finance: [
    {
      title: "SETTINGS",
      items: [{ label: "Billing", href: "/app/settings/billing", icon: CreditCard }],
    },
  ],
};

interface AccessRule {
  prefix: string;
  allowed: Persona[];
}

const shared: Persona[] = ["owner", "agent", "supervisor", "designer", "developer", "admin"];

const accessRules: AccessRule[] = [
  { prefix: "/app/settings/billing", allowed: ["admin", "finance"] },
  { prefix: "/app/workspace", allowed: ["agent", "supervisor"] },
  { prefix: "/app/supervisor", allowed: ["supervisor"] },
  { prefix: "/app/designer", allowed: ["designer"] },
  { prefix: "/app/developer", allowed: ["developer"] },
  { prefix: "/app/settings", allowed: ["admin"] },
  { prefix: "/app/profile", allowed: shared },
  { prefix: "/app/customers", allowed: shared },
  { prefix: "/app/interactions", allowed: shared },
  { prefix: "/app/activity", allowed: shared },
  { prefix: "/app/reports", allowed: shared },
];

export function personaAllows(persona: Persona, pathname: string): boolean {
  if (persona === "owner") return true;
  if (pathname === "/app") return persona !== "finance";
  const rule = [...accessRules]
    .sort((a, b) => b.prefix.length - a.prefix.length)
    .find((candidate) => pathname === candidate.prefix || pathname.startsWith(`${candidate.prefix}/`));
  return rule ? rule.allowed.includes(persona) : false;
}

export function restrictedTo(pathname: string): PersonaMeta[] {
  const rule = [...accessRules]
    .sort((a, b) => b.prefix.length - a.prefix.length)
    .find((candidate) => pathname === candidate.prefix || pathname.startsWith(`${candidate.prefix}/`));
  if (!rule) return personas;
  return personas.filter((persona) => rule.allowed.includes(persona.id) || persona.id === "owner");
}

const segmentLabels: Record<string, string> = {
  app: "Workspace",
  workspace: "Escalation",
  omnichannel: "Escalation desk",
  history: "History",
  performance: "Performance",
  supervisor: "Oversight",
  queues: "Queues",
  agents: "Agents",
  "qa-studio": "Quality reviews",
  approvals: "Approvals",
  designer: "Build & manage",
  "voice-agents": "Voice agents",
  workflows: "Workflows",
  campaigns: "Campaigns",
  runs: "Execution history",
  developer: "Platform",
  "api-keys": "API keys",
  webhooks: "Webhooks",
  settings: "Settings",
  profile: "My profile",
  organisation: "Organisation",
  team: "Team",
  security: "Security",
  telephony: "Telephony",
  integrations: "Integrations",
  billing: "Billing",
  compliance: "Compliance",
  customers: "Customers",
  interactions: "Interactions",
  activity: "Activity",
  reports: "Reports",
  "financial-actions": "Financial action",
  "payment-support": "Payment support",
  "payment-date-support": "Payment date support",
  "payment-follow-up": "Payment follow-up",
  "mia-chen": "Mia Chen",
  "jordan-lee": "Jordan Lee",
  kx2841: "KX-2841",
  "kx-2841": "KX-2841",
  a1: "Ibrahim Adeyinka",
  a2: "Dana Whitfield",
  a3: "Kofi Mensah",
  a4: "Amara Osei",
  a5: "Sara Lindqvist",
  a6: "Bayo Okoro",
};

export function breadcrumbSegments(pathname: string): string[] {
  const segments = pathname
    .split("/")
    .filter(Boolean)
    .filter((segment) => segment !== "app");

  return segments.map((segment, index) => {
    if (/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(segment)) {
      const parent = segments[index - 1];
      if (parent === "voice-agents") return "Voice agent";
      if (parent === "workflows") return "Workflow";
      return "Details";
    }
    return segmentLabels[segment] ?? segment.replace(/-/g, " ");
  });
}
