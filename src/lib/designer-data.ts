export interface VoiceAgent {
  id: string;
  name: string;
  role: string;
  status: "Live" | "Draft" | "Paused";
  voice: string;
  language: string;
  calls: number;
  resolution: number;
  tone: string;
  greeting: string;
  systemPrompt: string;
  guardrails: string[];
  tools: { name: string; enabled: boolean; description: string }[];
}

export const voiceAgents: VoiceAgent[] = [
  {
    id: "va-payments",
    name: "Payments Assistant",
    role: "Reschedules, payment dates and reminders",
    status: "Live",
    voice: "Amara · Warm",
    language: "English (UK)",
    calls: 4820,
    resolution: 82,
    tone: "Warm, concise, reassuring",
    greeting: "Hi, you're through to Northstar Financial. How can I help with your account today?",
    systemPrompt: "You are a warm, precise payments assistant for Northstar Financial. Verify identity before discussing account details. Never share full card numbers. Offer the first goodwill reschedule once per year, then escalate.",
    guardrails: ["Never reveal full card numbers", "Always verify identity first", "No financial advice", "Escalate on complaint language"],
    tools: [
      { name: "verify_identity", enabled: true, description: "Approved identity verification" },
      { name: "payments.reschedule", enabled: true, description: "Move a payment date within policy" },
      { name: "send_email_confirmation", enabled: true, description: "Email confirmation to the customer" },
      { name: "refunds.issue", enabled: false, description: "Issue a refund (requires approval)" },
    ],
  },
  {
    id: "va-cards",
    name: "Card Services Assistant",
    role: "Lost cards, activations and replacements",
    status: "Draft",
    voice: "Kwame · Calm",
    language: "English (UK)",
    calls: 0,
    resolution: 0,
    tone: "Calm, efficient",
    greeting: "Hello, Northstar card services here. I can help with a lost, stolen or new card today.",
    systemPrompt: "You are a calm card-services assistant. Immediately block a lost or stolen card, then arrange a replacement. Explain fees only when asked.",
    guardrails: ["Block cards on loss without delay", "Never reveal full card numbers", "Confirm delivery address"],
    tools: [
      { name: "cards.block", enabled: true, description: "Block a card immediately" },
      { name: "cards.replace", enabled: true, description: "Order a replacement card" },
      { name: "cards.activate", enabled: false, description: "Activate a new card" },
    ],
  },
];

export interface Campaign {
  id: string;
  name: string;
  channel: "WhatsApp" | "SMS" | "Voice" | "Email";
  audience: string;
  reach: number;
  status: "Draft" | "Scheduled" | "Completed" | "Paused";
  sent: number;
  engaged: number;
  schedule: string;
  message: string;
}

export const campaigns: Campaign[] = [
  { id: "card-activation", name: "Card activation reminder", channel: "WhatsApp", audience: "New cardholders · last 30 days", reach: 380, status: "Completed", sent: 380, engaged: 141, schedule: "Sent 14 Oct, 09:00", message: "Hi {{first_name}}, your new Northstar card is ready. Tap to activate in under a minute." },
  { id: "payment-reminder", name: "Upcoming payment reminder", channel: "SMS", audience: "Payments due in 3 days", reach: 1240, status: "Scheduled", sent: 0, engaged: 0, schedule: "Scheduled 18 Oct, 08:30", message: "Northstar: your payment of {{amount}} is due {{date}}. Reply HELP for support." },
  { id: "autopay-nudge", name: "Switch to Autopay", channel: "Email", audience: "Frequent late payers", reach: 620, status: "Draft", sent: 0, engaged: 0, schedule: "Not scheduled", message: "Set up Autopay and never miss a payment. It takes two minutes." },
  { id: "winback", name: "Dormant account win-back", channel: "Voice", audience: "No login in 90 days", reach: 210, status: "Paused", sent: 64, engaged: 19, schedule: "Paused 11 Oct", message: "AI voice outreach offering a personalised check-in." },
];

export const audienceSegments = [
  "New cardholders · last 30 days",
  "Payments due in 3 days",
  "Frequent late payers",
  "No login in 90 days",
  "High-value customers",
];
