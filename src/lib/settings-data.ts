export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  color: string;
  email: string;
  role: "Owner" | "Admin" | "Supervisor" | "Agent" | "Designer" | "Developer";
  status: "Active" | "Invited" | "Suspended";
  lastActive: string;
}

export const teamMembers: TeamMember[] = [
  { id: "u-1", name: "Alex Mensah", initials: "AM", color: "peach", email: "alex@northstar.example", role: "Owner", status: "Active", lastActive: "Now" },
  { id: "u-2", name: "Amaka Nwosu", initials: "AN", color: "lavender", email: "amaka@northstar.example", role: "Supervisor", status: "Active", lastActive: "5 min ago" },
  { id: "u-3", name: "Ibrahim Adeyinka", initials: "IA", color: "blue", email: "ibrahim@northstar.example", role: "Agent", status: "Active", lastActive: "On call" },
  { id: "u-4", name: "Tolu Bello", initials: "TB", color: "green", email: "tolu@northstar.example", role: "Designer", status: "Active", lastActive: "2 hr ago" },
  { id: "u-5", name: "Chidi Okonkwo", initials: "CO", color: "yellow", email: "chidi@northstar.example", role: "Developer", status: "Active", lastActive: "Yesterday" },
  { id: "u-6", name: "Dana Whitfield", initials: "DW", color: "blue", email: "dana@northstar.example", role: "Agent", status: "Invited", lastActive: "Pending" },
];

export const rolePermissions: { role: string; permissions: string[] }[] = [
  { role: "Owner", permissions: ["Full access", "Billing", "Delete org"] },
  { role: "Admin", permissions: ["Team", "Telephony", "Billing", "Compliance"] },
  { role: "Supervisor", permissions: ["Queues", "QA", "Approvals", "Interventions"] },
  { role: "Designer", permissions: ["Workflows", "Voice agents", "Campaigns"] },
  { role: "Developer", permissions: ["API keys", "Webhooks", "Traces"] },
  { role: "Agent", permissions: ["Workspace", "Own history", "Wrap-ups"] },
];

export interface PhoneNumber {
  id: string;
  number: string;
  label: string;
  queue: string;
  provider: "Twilio" | "SIP trunk" | "WebRTC";
  status: "Active" | "Provisioning";
}

export const phoneNumbers: PhoneNumber[] = [
  { id: "n-1", number: "+44 20 7946 0101", label: "Main inbound line", queue: "Kora · Payments", provider: "Twilio", status: "Active" },
  { id: "n-2", number: "+44 20 7946 0142", label: "Card services", queue: "Kora · Card services", provider: "Twilio", status: "Active" },
  { id: "n-3", number: "+44 20 7946 0188", label: "Priority banking", queue: "Kora · Account help", provider: "SIP trunk", status: "Active" },
  { id: "n-4", number: "+44 20 7946 0199", label: "New regional line", queue: "Unassigned", provider: "Twilio", status: "Provisioning" },
];

export const telephonyProviders = [
  { id: "twilio", name: "Twilio Programmable Voice", detail: "Connected · 3 numbers", status: "Connected" },
  { id: "sip", name: "Northstar SIP trunk", detail: "Connected · 1 number", status: "Connected" },
  { id: "webrtc", name: "Browser WebRTC (built-in)", detail: "Always available to agents", status: "Built-in" },
];

export interface Invoice {
  id: string;
  period: string;
  amount: string;
  status: "Paid" | "Due" | "Draft";
  date: string;
}

export const invoices: Invoice[] = [
  { id: "INV-2026-10", period: "October 2026", amount: "₦1,840,000", status: "Due", date: "Due 01 Nov 2026" },
  { id: "INV-2026-09", period: "September 2026", amount: "₦1,712,400", status: "Paid", date: "Paid 01 Oct 2026" },
  { id: "INV-2026-08", period: "August 2026", amount: "₦1,655,900", status: "Paid", date: "Paid 01 Sep 2026" },
];

export interface AuditEvent {
  id: string;
  actor: string;
  action: string;
  target: string;
  time: string;
  tone: "normal" | "sensitive";
}

export const auditLog: AuditEvent[] = [
  { id: "ae-1", actor: "Amaka Nwosu", action: "Approved refund", target: "FA-1090 · ₦45,000", time: "10:41", tone: "sensitive" },
  { id: "ae-2", actor: "Alex Mensah", action: "Updated retention policy", target: "Voice recordings · 90 → 180 days", time: "09:20", tone: "sensitive" },
  { id: "ae-3", actor: "Tolu Bello", action: "Published workflow", target: "Payment date support v2.4", time: "Yesterday 16:05", tone: "normal" },
  { id: "ae-4", actor: "Chidi Okonkwo", action: "Created API key", target: "Analytics pipeline", time: "Yesterday 11:32", tone: "sensitive" },
  { id: "ae-5", actor: "Amaka Nwosu", action: "Started intervention", target: "Dana Whitfield · Monitor", time: "Yesterday 10:14", tone: "sensitive" },
];
