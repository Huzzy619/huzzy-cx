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
  | "finance"
  /** A membership role the console doesn't know. Fails closed: profile only (IA-02). */
  | "unrecognised";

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
  supervisor: "/app/supervisor",
  designer: "/app/designer/voice-agents",
  developer: "/app/developer/webhooks",
  admin: "/app/settings",
  finance: "/app/settings/billing",
  unrecognised: "/app/profile",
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
const home: NavGroup = { title: "Home", items: [overviewItem] };
const build: NavGroup = {
  title: "Build",
  items: [
    { label: "Voice agents", href: "/app/designer/voice-agents", icon: Headphones },
    { label: "Workflows", href: "/app/designer/workflows", icon: Workflow },
    { label: "Campaigns", href: "/app/designer/campaigns", icon: Megaphone },
  ],
};
// The Floor holds queues and people (IA-30); their pages stay reachable from it.
const operate: NavGroup = {
  title: "Operate",
  items: [
    { label: "Floor", href: "/app/supervisor", icon: ListTodo },
    { label: "Escalation desk", href: "/app/workspace/omnichannel", icon: Inbox },
    { label: "Approvals", href: "/app/supervisor/approvals", icon: ShieldCheck },
    { label: "Quality reviews", href: "/app/supervisor/qa-studio", icon: Radio },
  ],
};
const conversations: NavItem = { label: "Conversations", href: "/app/interactions", icon: MessageSquare };
const reports: NavItem = { label: "Reports", href: "/app/reports", icon: BarChart3 };
const customers: NavItem = { label: "Customers", href: "/app/customers", icon: Users };

const settingsEntry: NavItem = { label: "Settings", href: "/app/settings", icon: Settings2 };
const developerEntry: NavItem = { label: "Developer", href: "/app/developer/api-keys", icon: Code2 };

/** Sidebar groups per persona (persona_ia.md §3.2): at most five, daily work first. */
export const navByPersona: Record<Persona, NavGroup[]> = {
  owner: [home, build, operate, { title: "Insights", items: [conversations, reports, customers] }],
  supervisor: [home, operate, { title: "Insights", items: [conversations, reports, customers] }],
  agent: [
    home,
    {
      title: "Work",
      items: [
        { label: "Escalation desk", href: "/app/workspace/omnichannel", icon: Inbox },
        { label: "My conversations", href: "/app/interactions?view=mine", icon: History },
        { label: "My performance", href: "/app/workspace/performance", icon: BarChart3 },
      ],
    },
    { title: "Insights", items: [customers] },
  ],
  designer: [home, build, { title: "Insights", items: [conversations, customers] }],
  developer: [home, { title: "Insights", items: [conversations, reports] }],
  admin: [home, { title: "Insights", items: [conversations, reports] }],
  finance: [{ title: "Billing", items: [{ label: "Billing", href: "/app/settings/billing", icon: CreditCard }] }],
  unrecognised: [],
};

/** Single sidebar entries pinned above the user menu (IA-22): Settings opens the hub. */
export const navFooterByPersona: Record<Persona, NavItem[]> = {
  owner: [settingsEntry, developerEntry],
  admin: [settingsEntry],
  developer: [developerEntry],
  supervisor: [],
  agent: [],
  designer: [],
  finance: [],
  unrecognised: [],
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
  { prefix: "/app/notifications", allowed: [...shared, "finance"] },
  { prefix: "/app/customers", allowed: shared },
  { prefix: "/app/interactions", allowed: shared },
  { prefix: "/app/activity", allowed: shared },
  { prefix: "/app/reports", allowed: shared },
];

export function personaAllows(persona: Persona, pathname: string): boolean {
  if (persona === "owner") return true;
  if (persona === "unrecognised") return pathname === "/app/profile";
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
  supervisor: "Floor",
  intervene: "Intervention",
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
  notifications: "Notifications",
  organisation: "Organisation",
  team: "Team",
  security: "Security",
  telephony: "Telephony",
  integrations: "Integrations",
  billing: "Billing",
  compliance: "Compliance",
  customers: "Customers",
  interactions: "Conversations",
  activity: "Activity",
  reports: "Reports",
};

export function breadcrumbSegments(pathname: string, titles: Record<string, string> = {}): string[] {
  const segments = pathname
    .split("/")
    .filter(Boolean)
    .filter((segment) => segment !== "app");

  return segments.map((segment, index) => {
    if (/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(segment)) {
      if (titles[segment]) return titles[segment];
      const parent = segments[index - 1];
      if (parent === "voice-agents") return "Voice agent";
      if (parent === "workflows") return "Workflow";
      return "Details";
    }
    return segmentLabels[segment] ?? segment.replace(/-/g, " ");
  });
}
