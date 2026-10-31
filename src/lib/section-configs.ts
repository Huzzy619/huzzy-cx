import type { SectionConfig } from "@/components/generic-section";

export const queues: SectionConfig = {
  title: "Escalation queues", eyebrow: "OVERSIGHT", description: "Demand and availability for human takeover—not the default path for every contact.", action: "Create queue",
  columns: ["QUEUE", "WAITING", "AVAILABLE", "SERVICE LEVEL", "STATUS"],
  rows: [["Payment support", "03", "8 / 10", "92%", "Healthy"], ["Card services", "07", "6 / 8", "86%", "Watch"], ["Account access", "02", "5 / 6", "96%", "Healthy"]],
  rowHrefs: ["/app/supervisor/queues/payment-support", "/app/supervisor/queues/card-services", "/app/supervisor/queues/account-access"],
  stats: [["Escalation queues", "03", "Across this workspace"], ["Waiting now", "12", "Escalations only"], ["SLA achieved", "91%", "Last 30 minutes"]],
};

export const agents: SectionConfig = {
  title: "Escalation capacity", eyebrow: "OVERSIGHT", description: "Human presence and coverage for escalations and approvals.", action: "Add schedule",
  columns: ["TEAM / QUEUE", "SCHEDULED", "AVAILABLE", "FORECAST", "STATUS"],
  rows: [["Payment support", "10 agents", "8 agents", "Normal", "Healthy"], ["Card services", "8 agents", "6 agents", "Elevated", "Watch"], ["Account access", "6 agents", "5 agents", "Normal", "Healthy"]],
  stats: [["On shift", "24", "Humans across escalation queues"], ["Available", "19", "Ready for handoffs"], ["On break", "04", "Scheduled breaks"]],
};

export const qaStudio: SectionConfig = {
  title: "QA Studio", eyebrow: "OVERSIGHT", description: "Review AI- and human-handled interactions, recordings, and scorecards.", action: "New evaluation",
  columns: ["INTERACTION", "AGENT", "CHANNEL", "SCORE", "STATUS"],
  rows: [["call_7a8f9b2c", "Ibrahim Aliyu", "Voice · 05:40", "90 / 100", "Scored"], ["call_3d1c88af", "Ngozi Okafor", "WhatsApp · 06:12", "—", "Pending"], ["call_9f2b71de", "Tunde Bakare", "Voice · 03:24", "84 / 100", "Scored"]],
  rowHrefs: ["/app/supervisor/qa-studio/call_7a8f9b2c", "/app/supervisor/qa-studio/call_3d1c88af", "/app/supervisor/qa-studio/call_9f2b71de"],
  stats: [["Awaiting evaluation", "03", "Across all agents"], ["Average score", "4.6 / 5", "Rolling 7 days"], ["Evaluations today", "12", "Completed by QA leads"]],
};

export const approvals: SectionConfig = {
  title: "Approvals", eyebrow: "GOVERNANCE", description: "Review high-risk actions that need a considered, human decision.", action: "View policies",
  columns: ["REQUEST", "CUSTOMER", "SUBMITTED", "POLICY", "STATUS"],
  rows: [["Payment arrangement", "Mia Chen", "10:38 AM", "Payment support", "Needs review"], ["Fee adjustment", "Jordan Lee", "10:22 AM", "Card services", "Needs review"], ["Payment arrangement", "Sam Rivera", "09:46 AM", "Payment support", "Approved"]],
  rowHrefs: ["/app/supervisor/approvals/fa-1092", "/app/supervisor/approvals/fa-1088", "/app/supervisor/approvals/fa-1080"],
  stats: [["Pending sign-off", "02", "Awaiting your decision"], ["Approved today", "07", "Recorded in audit trail"], ["Escalated", "01", "Finance Director review"]],
};

export const history: SectionConfig = {
  title: "Interaction history", eyebrow: "ESCALATION", description: "Escalations you handled and your personal recording archive.", action: "Export history",
  columns: ["INTERACTION", "CUSTOMER", "CHANNEL", "DURATION", "OUTCOME"],
  rows: [["KX-2841", "Mia Chen", "Inbound voice", "04:32", "Resolved"], ["KX-2836", "Jordan Lee", "WhatsApp", "12:04", "Handed off"], ["KX-2829", "Sam Rivera", "Inbound voice", "02:48", "Resolved"]],
  rowHrefs: ["/app/interactions/KX-2841", "/app/interactions/KX-2836", "/app/interactions/KX-2829"],
  stats: [["Handoffs today", "48", "Taken from AI agents"], ["Avg. handle time", "04:12", "Voice and digital"], ["Recordings", "48", "Retained 90 days"]],
};

export const performance: SectionConfig = {
  title: "Performance", eyebrow: "ESCALATION", description: "Your escalation SLA, QA scores, and after-call work metrics.", action: "Export summary",
  columns: ["METRIC", "TODAY", "TEAM AVG.", "TARGET", "STATUS"],
  rows: [["SLA adherence", "94%", "91%", "90%", "On target"], ["Quality score", "4.8 / 5", "4.6 / 5", "4.5 / 5", "Exceeds"], ["Avg. after-call work", "00:42", "00:58", "≤ 01:00", "On target"]],
  stats: [["Quality score", "4.8", "Rolling 30-day average"], ["SLA adherence", "94%", "Above team average"], ["After-call work", "00:42", "Below target ceiling"]],
};

export const activity: SectionConfig = {
  title: "Activity", eyebrow: "INSIGHTS", description: "Meaningful events across agents, escalations, and tools.", action: "Export activity",
  columns: ["EVENT", "ACTOR", "RESOURCE", "TIME", "RESULT"],
  rows: [["Agent resolved", "Kora · Payments", "KX-2841 · Mia Chen", "10:38 AM", "Completed"], ["Escalation accepted", "Alex Morgan", "KX-2836 · Jordan Lee", "10:36 AM", "Completed"], ["Human joined queue", "Jamie Park", "Payment support", "10:31 AM", "Completed"]],
};

export const reports: SectionConfig = {
  title: "Reports", eyebrow: "INSIGHTS", description: "Automation resolution, escalations, and service performance.", action: "Export report",
  columns: ["REPORT", "PERIOD", "OWNER", "UPDATED", "STATUS"],
  rows: [["Daily operations", "Today", "Operations", "10:42 AM", "Ready"], ["AI agent outcomes", "Last 7 days", "AI operations", "09:10 AM", "Ready"], ["Escalation levels", "Last 30 days", "Workforce", "Yesterday", "Ready"]],
};

export const customers: SectionConfig = {
  title: "Customers", eyebrow: "ESCALATION", description: "Customer context for escalations and agent-completed interactions.", action: "Add customer",
  columns: ["CUSTOMER", "CUSTOMER ID", "LAST INTERACTION", "OPEN ITEMS", "STATUS"],
  rows: [["Mia Chen", "••• 2841", "Today, 10:38 AM", "1", "Active"], ["Jordan Lee", "••• 6630", "Today, 10:31 AM", "1", "Active"], ["Sam Rivera", "••• 9082", "Today, 10:26 AM", "0", "Active"]],
  rowHrefs: ["/app/customers/mia-chen", "/app/customers/jordan-lee", "/app/customers/sam-rivera"],
};

export const voiceAgents: SectionConfig = {
  title: "Voice agents", eyebrow: "BUILD & MANAGE", description: "Specialized agents that execute CX work—publish versions and manage tool allowlists.", action: "Create voice agent",
  columns: ["VOICE AGENT", "PURPOSE", "CURRENT VERSION", "LAST UPDATED", "STATUS"],
  rows: [["Kora · Payments", "Payment support", "v1.8 · Published", "Oct 10, 2026", "Active"], ["Kora · Card services", "Card support", "v1.3 · Published", "Oct 08, 2026", "Active"], ["Kora · Account help", "Account access", "v0.9 · Draft", "Oct 06, 2026", "Draft"]],
  rowHrefs: ["/app/designer/voice-agents/payments", "/app/designer/voice-agents/card-services", "/app/designer/voice-agents/account-help"],
};

export const workflows: SectionConfig = {
  title: "Workflows", eyebrow: "BUILD & MANAGE", description: "Orchestrate gated tools, waits, and escalation nodes behind your agents.", action: "New workflow",
  columns: ["WORKFLOW", "TRIGGER", "LAST RUN", "VERSION", "STATUS"],
  rows: [["Payment date support", "Inbound request", "2 min ago", "v2.4", "Published"], ["Card replacement", "Card lost or stolen", "18 min ago", "v1.7", "Published"], ["Account recovery", "Access issue", "1 hr ago", "v0.8", "Draft"]],
  rowHrefs: ["/app/designer/workflows/payment-date-support", "/app/designer/workflows/card-replacement", "/app/designer/workflows/account-recovery"],
};

export const campaigns: SectionConfig = {
  title: "Campaigns", eyebrow: "BUILD & MANAGE", description: "Review outbound activity, callbacks, and campaign progress.", action: "Create campaign",
  columns: ["CAMPAIGN", "AUDIENCE", "ATTEMPTS", "COMPLETION", "STATUS"],
  rows: [["Payment follow-up", "1,240 customers", "842", "68%", "Active"], ["Card activation", "380 customers", "380", "100%", "Completed"], ["Service update", "Draft audience", "—", "—", "Draft"]],
  rowHrefs: ["/app/designer/campaigns/payment-follow-up", "/app/designer/campaigns/card-activation", "/app/designer/campaigns/service-update"],
};

export const apiKeys: SectionConfig = {
  title: "API keys", eyebrow: "PLATFORM", description: "Scoped tokens for your integrations, with environment separation.", action: "Create API key",
  columns: ["KEY NAME", "SCOPES", "ENVIRONMENT", "CREATED", "STATUS"],
  rows: [["ERP sync", "interactions:read, callbacks:create", "Live", "Oct 02, 2026", "Active"], ["CRM connector", "interactions:read", "Test", "Sep 24, 2026", "Active"], ["Legacy import", "interactions:read", "Test", "Aug 11, 2026", "Revoked"]],
};

export const webhooks: SectionConfig = {
  title: "Webhooks", eyebrow: "PLATFORM", description: "Event egress subscriptions, signing secrets, and delivery health.", action: "Add endpoint",
  columns: ["ENDPOINT", "TOPICS", "DELIVERIES", "FAILURES", "STATUS"],
  rows: [["api.paydirect.ng", "interaction.completed", "14,290", "3", "Active"], ["crm.bank.ng", "high_risk_action.succeeded", "8,120", "0", "Active"], ["legacy.internal", "call.failed", "—", "—", "Disabled"]],
  rowHrefs: ["/app/developer/webhooks/dlq", "/app/developer/webhooks/dlq", "/app/developer/webhooks"],
};

export const dlq: SectionConfig = {
  title: "Dead-letter queue", eyebrow: "PLATFORM", description: "Deliveries that exhausted retries and are ready for inspection or replay.", action: "Retry all",
  columns: ["DELIVERY ID", "EVENT TOPIC", "TARGET URL", "FAILURES", "STATUS"],
  rows: [["dlq_01H8X92", "high_risk_action.succeeded", "api.bank.ng", "5 / 5 max", "Timed out"], ["dlq_01H8Y11", "interaction.completed", "crm.bank.ng", "5 / 5 max", "Failed"], ["dlq_01H8Z04", "call.failed", "legacy.internal", "3 / 5 max", "Retrying"]],
  rowHrefs: ["/app/developer/webhooks/dlq/dlq_01H8X92", "/app/developer/webhooks/dlq/dlq_01H8Y11", "/app/developer/webhooks/dlq/dlq_01H8Z04"],
  stats: [["Dead-lettered", "03", "Awaiting replay"], ["Delivered today", "14,290", "P99 latency 142ms"], ["Success rate", "99.98%", "Last 24 hours"]],
};

export const traces: SectionConfig = {
  title: "Traces", eyebrow: "PLATFORM", description: "Distributed traces and correlation IDs for the interactions you serve.", action: "Export traces",
  columns: ["TRACE ID", "SERVICE", "DURATION", "SPANS", "STATUS"],
  rows: [["corr_8f7b3a9c", "interaction-pipeline", "512 ms", "18", "Ok"], ["corr_4e2d41a8", "high-risk-execution", "5,002 ms", "24", "Timeout"], ["corr_9a1c07de", "voice-gateway", "238 ms", "11", "Ok"]],
};

export const organisation: SectionConfig = {
  title: "Organisation", eyebrow: "SETTINGS", description: "Company identity, regulatory grounding, and operating defaults.", action: "Edit settings",
  columns: ["SETTING", "CURRENT VALUE", "SCOPE", "LAST UPDATED", "STATUS"],
  rows: [["Workspace name", "Northstar Financial", "Organisation", "Oct 12, 2026", "Active"], ["Default timezone", "Europe/London", "Organisation", "Oct 10, 2026", "Active"], ["Operating hours", "Mon–Fri · 08:00–18:00", "Organisation", "Oct 08, 2026", "Active"]],
};

export const team: SectionConfig = {
  title: "Team", eyebrow: "SETTINGS", description: "Memberships, role assignments, skills, and delivery modes.", action: "Invite member",
  columns: ["MEMBER", "ROLE", "SKILLS", "DELIVERY MODE", "STATUS"],
  rows: [["Ibrahim Aliyu", "Agent", "Payments, Disputes", "WebRTC", "Active"], ["Amaka Nwosu", "Supervisor", "QA, Coaching", "WebRTC", "Active"], ["Chidi Okonkwo", "Developer", "Integrations", "SIP device", "Active"]],
  rowHrefs: ["/app/settings/team", "/app/settings/team", "/app/settings/team"],
};

export const telephony: SectionConfig = {
  title: "Telephony", eyebrow: "SETTINGS", description: "BYOC SIP trunks, interconnect capacity, and DID allocation.", action: "Add trunk",
  columns: ["TRUNK", "PROVIDER", "DIRECTION", "CHANNELS", "STATUS"],
  rows: [["MTN Primary SIP", "BYOC (E1)", "Dual", "30 channels", "Active"], ["Airtel Secondary", "BYOC (SIP)", "Inbound", "15 channels", "Active"], ["Twilio Elastic", "CPaaS (US)", "Outbound", "10 channels", "Standby"]],
};

export const billing: SectionConfig = {
  title: "Billing", eyebrow: "SETTINGS", description: "Lago metered subscriptions, invoices, and the prepaid usage wallet.", action: "Top up wallet",
  columns: ["ITEM", "PERIOD", "AMOUNT", "METHOD", "STATUS"],
  rows: [["Subscription seats", "October 2026", "₦412,450.00", "Lago invoice", "Paid"], ["Voice minutes", "October 2026", "₦86,120.00", "Metered usage", "Accruing"], ["Wallet top-up", "11 Oct 2026", "₦25,000.00", "Paystack", "Succeeded"]],
  stats: [["Active seats", "42", "6 supervisors · 2 admins"], ["Invoiced MTD", "₦412,450", "Lago metered subscription"], ["Wallet balance", "₦18,240.50", "Auto-recharge enabled"]],
};

export const compliance: SectionConfig = {
  title: "Compliance", eyebrow: "SETTINGS", description: "Retention policy, PII scrubbing, and the immutable audit trail.", action: "Export audit log",
  columns: ["POLICY", "CURRENT VALUE", "SCOPE", "LAST REVIEWED", "STATUS"],
  rows: [["Recording retention", "90 days", "Voice", "Oct 12, 2026", "Enforced"], ["PII scrubbing", "Enabled", "Transcripts", "Oct 12, 2026", "Enforced"], ["National DND filtering", "Enabled", "Campaigns", "Oct 10, 2026", "Enforced"]],
};
