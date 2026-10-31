export interface WorkspaceCustomer {
  initials: string;
  customer: string;
  phone: string;
  kyc: string;
  verification: "Cleared" | "Pending" | "Failed";
  intent: string;
  details: string;
  reference: string;
  status: string;
  tags: string[];
  history: { time: string; channel: string; summary: string }[];
}

export const offerCustomer: WorkspaceCustomer = {
  initials: "MC",
  customer: "Mia Chen",
  phone: "+44 7700 900 118",
  kyc: "Verified 12 Apr 2026",
  verification: "Cleared",
  intent: "Move upcoming payment date",
  details: "Requested to shift the 28 Apr instalment to 05 May. One prior successful reschedule on record.",
  reference: "KX-2841",
  status: "Gold · Autopay active",
  tags: ["Priority", "Autopay", "Reschedule"],
  history: [
    { time: "10:38 AM", channel: "Voice", summary: "Payment date reschedule request (current)" },
    { time: "12 Apr", channel: "Chat", summary: "Confirmed new card details" },
    { time: "03 Mar", channel: "Email", summary: "Rescheduled instalment to 28 Apr" },
  ],
};

export const sttScript: { speaker: "Customer" | "Agent" | "System"; text: string }[] = [
  { speaker: "System", text: "Secure voice session established. Recording consent captured." },
  { speaker: "Agent", text: "Good morning, you're through to Northstar Financial. My name is Ibrahim — how can I help today?" },
  { speaker: "Customer", text: "Hi, I need to move my next payment. It's due on the 28th and money is tight this month." },
  { speaker: "Agent", text: "Of course, I can look at moving that instalment. Let me verify your details first — can you confirm the last four digits of the card on file?" },
  { speaker: "Customer", text: "Yes, it's 4 8 1 2." },
  { speaker: "Agent", text: "Thank you, that's confirmed. I can shift your instalment to the 5th of May with no fee the first time this year." },
  { speaker: "Customer", text: "That would really help. Can you send me confirmation by email?" },
  { speaker: "Agent", text: "Absolutely. I'll move the date and email a confirmation within the next few minutes." },
];

export const whatsappThreads = [
  {
    id: "wa-1",
    name: "Mia Chen",
    initials: "MC",
    color: "peach",
    waitingSeconds: 34,
    preview: "Thanks, that works for me — 5th May is fine.",
    messages: [
      { from: "customer" as const, text: "Hi, my payment is due soon and I'd like to move it.", time: "10:36" },
      { from: "agent" as const, text: "Hello Mia! I can help with that. Let me pull up your account.", time: "10:37" },
      { from: "customer" as const, text: "Thank you. Ideally the first week of next month.", time: "10:37" },
      { from: "agent" as const, text: "I can move it to 5 May with no fee the first time this year.", time: "10:38" },
      { from: "customer" as const, text: "Thanks, that works for me — 5th May is fine.", time: "10:38" },
    ],
  },
  {
    id: "wa-2",
    name: "Jordan Lee",
    initials: "JL",
    color: "blue",
    waitingSeconds: 121,
    preview: "Is there a fee for the replacement card?",
    messages: [
      { from: "customer" as const, text: "My card was swallowed by an ATM last night.", time: "10:29" },
      { from: "agent" as const, text: "Sorry to hear that. I can arrange a replacement.", time: "10:30" },
      { from: "customer" as const, text: "Is there a fee for the replacement card?", time: "10:31" },
    ],
  },
  {
    id: "wa-3",
    name: "Sam Rivera",
    initials: "SR",
    color: "lavender",
    waitingSeconds: 12,
    preview: "Can I get a statement for March?",
    messages: [
      { from: "customer" as const, text: "Can I get a statement for March?", time: "10:39" },
    ],
  },
];

export const dispositions = [
  "Resolved on first contact",
  "Resolved with follow-up",
  "Escalated to specialist",
  "Customer callback scheduled",
  "No resolution — customer ended",
];

export const transferTargets = [
  { name: "Card services", type: "Queue" as const, detail: "6 agents · 00:42 wait" },
  { name: "Payment support", type: "Queue" as const, detail: "4 agents · 00:18 wait" },
  { name: "Amaka Nwosu", type: "Supervisor" as const, detail: "Available · Payment escalation" },
  { name: "Dana Whitfield", type: "Agent" as const, detail: "Available · Card services" },
];

export const degradeCopy = {
  title: "Your network looks unstable",
  body: "Packet loss crossed 4% on the last media sample. To protect call quality you can switch delivery to your desk phone or mobile number.",
};
