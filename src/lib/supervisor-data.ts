export interface QueueRow {
  id: string;
  name: string;
  waiting: number;
  available: number;
  longestWait: string;
  serviceLevel: number;
  slaTarget: number;
  agentsOnCall: number;
  abandoned: number;
}

export const queueRows: QueueRow[] = [
  { id: "q-pay", name: "Payment support", waiting: 4, available: 6, longestWait: "02:18", serviceLevel: 92, slaTarget: 80, agentsOnCall: 9, abandoned: 1 },
  { id: "q-card", name: "Card services", waiting: 7, available: 3, longestWait: "03:41", serviceLevel: 71, slaTarget: 80, agentsOnCall: 11, abandoned: 4 },
  { id: "q-access", name: "Account access", waiting: 1, available: 8, longestWait: "00:36", serviceLevel: 97, slaTarget: 80, agentsOnCall: 4, abandoned: 0 },
  { id: "q-lost", name: "Lost & fraud", waiting: 2, available: 2, longestWait: "01:05", serviceLevel: 88, slaTarget: 90, agentsOnCall: 6, abandoned: 0 },
  { id: "q-vip", name: "Priority banking", waiting: 0, available: 3, longestWait: "—", serviceLevel: 100, slaTarget: 90, agentsOnCall: 2, abandoned: 0 },
];

export interface AgentRow {
  id: string;
  name: string;
  initials: string;
  color: string;
  state: "On call" | "Available" | "After call" | "On break" | "Away";
  queue: string;
  handlingTime: string;
  adherence: number;
  onCall: boolean;
}

export const agentRows: AgentRow[] = [
  { id: "a1", name: "Ibrahim Adeyinka", initials: "IA", color: "peach", state: "On call", queue: "Payment support", handlingTime: "04:32", adherence: 96, onCall: true },
  { id: "a2", name: "Dana Whitfield", initials: "DW", color: "blue", state: "On call", queue: "Card services", handlingTime: "08:10", adherence: 91, onCall: true },
  { id: "a3", name: "Kofi Mensah", initials: "KM", color: "green", state: "Available", queue: "Account access", handlingTime: "—", adherence: 99, onCall: false },
  { id: "a4", name: "Amara Osei", initials: "AO", color: "lavender", state: "After call", queue: "Payment support", handlingTime: "03:16", adherence: 88, onCall: false },
  { id: "a5", name: "Sara Lindqvist", initials: "SL", color: "yellow", state: "On break", queue: "Card services", handlingTime: "—", adherence: 84, onCall: false },
  { id: "a6", name: "Bayo Okoro", initials: "BO", color: "peach", state: "On call", queue: "Lost & fraud", handlingTime: "02:48", adherence: 94, onCall: true },
];

export interface QaEvaluation {
  id: string;
  customer: string;
  initials: string;
  color: string;
  agent: string;
  queue: string;
  date: string;
  score: number | null;
  status: "Pending" | "In review" | "Complete";
  flags: string[];
}

export const qaEvaluations: QaEvaluation[] = [
  { id: "qa-2841", customer: "Mia Chen", initials: "MC", color: "peach", agent: "Ibrahim Adeyinka", queue: "Payment support", date: "Today 10:38", score: null, status: "Pending", flags: ["Sensitive action"] },
  { id: "qa-2836", customer: "Priya Nair", initials: "PN", color: "yellow", agent: "Dana Whitfield", queue: "Card services", date: "Today 09:58", score: 82, status: "In review", flags: ["Escalation", "Verification"] },
  { id: "qa-2829", customer: "Tobi Adeyemi", initials: "TA", color: "green", agent: "Amara Osei", queue: "Account access", date: "Yesterday 17:41", score: 94, status: "Complete", flags: [] },
  { id: "qa-2821", customer: "Jordan Lee", initials: "JL", color: "blue", agent: "Kofi Mensah", queue: "Card services", date: "Yesterday 15:12", score: 71, status: "Complete", flags: ["Complaint"] },
];

export interface QaScorecardItem { category: string; points: number; awarded: number }

export const qaScorecard: QaScorecardItem[] = [
  { category: "Greeting & identity verification", points: 15, awarded: 15 },
  { category: "Active listening & empathy", points: 20, awarded: 18 },
  { category: "Accuracy of information", points: 20, awarded: 20 },
  { category: "Compliance & disclosure", points: 25, awarded: 22 },
  { category: "Resolution & next steps", points: 20, awarded: 18 },
];

export const qaTranscript = [
  { time: "00:04", speaker: "Agent", text: "Good morning, you're through to Northstar Financial. My name is Ibrahim — how can I help today?" },
  { time: "00:11", speaker: "Customer", text: "Hi, I need to move my next payment. It's due on the 28th and money is tight this month." },
  { time: "00:19", speaker: "Agent", text: "Of course. Let me verify your details first — last four digits of the card on file?" },
  { time: "00:26", speaker: "Customer", text: "Yes, it's 4 8 1 2." },
  { time: "00:31", speaker: "Agent", text: "Thank you. I can shift your instalment to the 5th of May with no fee the first time this year." },
];

export interface ApprovalRow {
  id: string;
  reference: string;
  type: string;
  amount: string;
  customer: string;
  requestedBy: string;
  risk: "Low" | "Medium" | "High";
  age: string;
}

export const approvalRows: ApprovalRow[] = [
  { id: "fa-1092", reference: "FA-1092", type: "Refund", amount: "₦45,000", customer: "Mia Chen", requestedBy: "Ibrahim Adeyinka", risk: "High", age: "2 min ago" },
  { id: "fa-1088", reference: "FA-1088", type: "Fee reversal", amount: "₦8,200", customer: "Priya Nair", requestedBy: "Dana Whitfield", risk: "Medium", age: "14 min ago" },
  { id: "fa-1081", reference: "FA-1081", type: "Credit adjustment", amount: "₦120,000", customer: "Olu Adeyinka", requestedBy: "Kofi Mensah", risk: "High", age: "31 min ago" },
  { id: "fa-1077", reference: "FA-1077", type: "Limit increase", amount: "₦250,000", customer: "Sara Okafor", requestedBy: "Amara Osei", risk: "Medium", age: "1 hr ago" },
  { id: "fa-1095", reference: "FA-1095", type: "Refund", amount: "₦30,000", customer: "Grace Bello", requestedBy: "Amaka Nwosu", risk: "Medium", age: "3 min ago" },
];

export interface AgentActivity {
  id: string;
  kind: "call" | "qa" | "coaching" | "presence" | "ticket";
  title: string;
  detail: string;
  time: string;
}

export interface AgentProfile {
  id: string;
  name: string;
  initials: string;
  color: string;
  role: string;
  state: AgentRow["state"];
  queue: string;
  onCall: boolean;
  email: string;
  phone: string;
  location: string;
  timezone: string;
  shift: string;
  joined: string;
  languages: string[];
  skills: string[];
  channels: string[];
  handledToday: number;
  avgHandleTime: string;
  csat: number;
  qaScore: number;
  firstContactResolution: number;
  adherence: number;
  coachingNotes: number;
  recentActivity: AgentActivity[];
}

export const agentProfiles: Record<string, AgentProfile> = {
  a1: {
    id: "a1", name: "Ibrahim Adeyinka", initials: "IA", color: "peach", role: "Senior Support Agent", state: "On call", queue: "Payment support", onCall: true,
    email: "ibrahim.adeyinka@northstar.example", phone: "+234 801 234 5678", location: "Lagos, Nigeria", timezone: "Africa/Lagos (WAT)", shift: "08:00 – 16:00 WAT", joined: "12 March 2023",
    languages: ["English", "Yoruba"], skills: ["Payments", "Collections", "VIP banking", "Fraud basics"], channels: ["Voice", "Chat", "Email"],
    handledToday: 34, avgHandleTime: "04:12", csat: 4.8, qaScore: 94, firstContactResolution: 87, adherence: 96, coachingNotes: 2,
    recentActivity: [
      { id: "act-1", kind: "call", title: "Live call — Mia Chen", detail: "Payment support · moved instalment to 5 May · 04:32 AHT", time: "Now" },
      { id: "act-2", kind: "qa", title: "QA evaluation KX-2841 flagged", detail: "Sensitive action flag — payment date change pending review", time: "Today 10:38" },
      { id: "act-3", kind: "ticket", title: "Wrap-up submitted", detail: "Category: Payment date support · resolution confirmed", time: "Today 10:31" },
      { id: "act-4", kind: "coaching", title: "Coaching session with Amaka N.", detail: "Focused on compliance disclosure wording — positive feedback", time: "Yesterday 16:00" },
      { id: "act-5", kind: "presence", title: "State change — After call → On call", detail: "Auto-routed from Payment support queue", time: "Today 09:58" },
    ],
  },
  a2: {
    id: "a2", name: "Dana Whitfield", initials: "DW", color: "blue", role: "Support Agent", state: "On call", queue: "Card services", onCall: true,
    email: "dana.whitfield@northstar.example", phone: "+44 7700 900321", location: "Manchester, UK", timezone: "Europe/London (GMT)", shift: "09:00 – 17:00 GMT", joined: "4 September 2023",
    languages: ["English"], skills: ["Card services", "Chargebacks", "Disputes"], channels: ["Voice", "Chat"],
    handledToday: 27, avgHandleTime: "05:02", csat: 4.5, qaScore: 82, firstContactResolution: 79, adherence: 91, coachingNotes: 1,
    recentActivity: [
      { id: "act-6", kind: "call", title: "Live call — Priya Nair", detail: "Card services · chargeback enquiry · 08:10 AHT", time: "Now" },
      { id: "act-7", kind: "qa", title: "QA evaluation KX-2836 in review", detail: "Score 82 · flags: Escalation, Verification", time: "Today 09:58" },
      { id: "act-8", kind: "presence", title: "State change — On break → On call", detail: "Returned early from break", time: "Today 09:41" },
      { id: "act-9", kind: "ticket", title: "Wrap-up submitted", detail: "Category: Payment follow-up · escalated to fraud team", time: "Yesterday 17:22" },
    ],
  },
  a3: {
    id: "a3", name: "Kofi Mensah", initials: "KM", color: "green", role: "Support Agent", state: "Available", queue: "Account access", onCall: false,
    email: "kofi.mensah@northstar.example", phone: "+233 24 123 4567", location: "Accra, Ghana", timezone: "Africa/Accra (GMT)", shift: "08:00 – 16:00 GMT", joined: "19 January 2024",
    languages: ["English", "Twi"], skills: ["Account access", "Identity verification", "Password resets"], channels: ["Voice", "Chat", "Email"],
    handledToday: 22, avgHandleTime: "03:40", csat: 4.9, qaScore: 91, firstContactResolution: 90, adherence: 99, coachingNotes: 0,
    recentActivity: [
      { id: "act-10", kind: "ticket", title: "Wrap-up submitted", detail: "Category: Payment support · account unlocked after verification", time: "Today 11:04" },
      { id: "act-11", kind: "presence", title: "State change — After call → Available", detail: "Queue: Account access", time: "Today 11:05" },
      { id: "act-12", kind: "qa", title: "QA evaluation KX-2821 completed", detail: "Score 71 · flag: Complaint — reviewed with supervisor", time: "Yesterday 15:12" },
      { id: "act-13", kind: "call", title: "Call handled — Jordan Lee", detail: "Account access · password reset completed · 03:12 AHT", time: "Yesterday 15:04" },
    ],
  },
  a4: {
    id: "a4", name: "Amara Osei", initials: "AO", color: "lavender", role: "Support Agent", state: "After call", queue: "Payment support", onCall: false,
    email: "amara.osei@northstar.example", phone: "+233 55 987 6543", location: "Kumasi, Ghana", timezone: "Africa/Accra (GMT)", shift: "10:00 – 18:00 GMT", joined: "2 July 2024",
    languages: ["English", "Twi"], skills: ["Payments", "Billing enquiries"], channels: ["Voice", "Chat"],
    handledToday: 19, avgHandleTime: "04:45", csat: 4.7, qaScore: 94, firstContactResolution: 84, adherence: 88, coachingNotes: 1,
    recentActivity: [
      { id: "act-14", kind: "presence", title: "State change — On call → After call", detail: "Wrap-up in progress", time: "Now" },
      { id: "act-15", kind: "qa", title: "QA evaluation KX-2829 completed", detail: "Score 94 — strongest compliance marks this week", time: "Yesterday 17:41" },
      { id: "act-16", kind: "call", title: "Call handled — Tobi Adeyemi", detail: "Account access · balance enquiry resolved · 04:02 AHT", time: "Yesterday 17:35" },
    ],
  },
  a5: {
    id: "a5", name: "Sara Lindqvist", initials: "SL", color: "yellow", role: "Support Agent", state: "On break", queue: "Card services", onCall: false,
    email: "sara.lindqvist@northstar.example", phone: "+46 70 123 45 67", location: "Stockholm, Sweden", timezone: "Europe/Stockholm (CET)", shift: "09:00 – 17:00 CET", joined: "15 October 2023",
    languages: ["English", "Swedish"], skills: ["Card services", "Nordic markets", "Chargebacks"], channels: ["Voice", "Email"],
    handledToday: 15, avgHandleTime: "05:20", csat: 4.4, qaScore: 86, firstContactResolution: 77, adherence: 84, coachingNotes: 2,
    recentActivity: [
      { id: "act-17", kind: "presence", title: "State change — Available → On break", detail: "Scheduled break", time: "Now" },
      { id: "act-18", kind: "ticket", title: "Wrap-up submitted", detail: "Category: Payment follow-up · callback scheduled", time: "Today 10:52" },
      { id: "act-19", kind: "coaching", title: "Coaching assigned", detail: "Handle-time reduction focus — due Friday", time: "Monday 14:00" },
    ],
  },
  a6: {
    id: "a6", name: "Bayo Okoro", initials: "BO", color: "peach", role: "Fraud Specialist", state: "On call", queue: "Lost & fraud", onCall: true,
    email: "bayo.okoro@northstar.example", phone: "+234 809 876 5432", location: "Abuja, Nigeria", timezone: "Africa/Lagos (WAT)", shift: "08:00 – 16:00 WAT", joined: "8 April 2022",
    languages: ["English", "Igbo"], skills: ["Fraud", "Disputes", "VIP banking", "Escalations"], channels: ["Voice", "Chat", "Email"],
    handledToday: 25, avgHandleTime: "06:05", csat: 4.9, qaScore: 96, firstContactResolution: 92, adherence: 94, coachingNotes: 0,
    recentActivity: [
      { id: "act-20", kind: "call", title: "Live call — Lost card report", detail: "Lost & fraud · card blocked, replacement ordered · 02:48 AHT", time: "Now" },
      { id: "act-21", kind: "ticket", title: "Escalation raised", detail: "Suspected account takeover — routed to fraud ops", time: "Today 09:12" },
      { id: "act-22", kind: "qa", title: "QA scorecard — perfect compliance", detail: "25/25 on compliance & disclosure", time: "Yesterday 12:30" },
    ],
  },
};
