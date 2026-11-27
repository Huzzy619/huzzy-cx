> **Target design, not current behaviour (note added 26 Nov 2026).** Parts of this are not built, including Whisper and Barge-In supervision. For what the app does today see the [README](../README.md#console) and the [UI audit](ui-ux-audit.md).

# Kora CX — Enterprise Frontend Implementation Blueprint & Technical Architecture

**Version:** 1.0

**Target Environment:** Production Next.js 15+ (App Router), React 19, TypeScript (Strict)

**Monorepo:** `kora-cx-web` (pnpm workspaces)

**Backend Master Contract:** Django Ninja OpenAPI 3.1 & WSS Gateway

---

## 1. Architectural Strategy & Boundary Definition

The frontend is an operational presentation and real-time execution shell. The Django Ninja control plane remains the single authoritative source of truth for multi-tenant isolation, RBAC/ABAC authorization, canonical interaction state transitions, routing logic, workflow DAG executions, and financial approvals.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                               FRONTEND APPLICATION BOUNDARY (NEXT.JS)                                  │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Public Marketing Engine (RSC)               Authenticated Multi-Persona Operations Shell (Client-Side) │
│ • Static Generation (SSG/ISR)               • Ephemeral State & Audio Controls (Zustand + LiveKit SDK) │
│ • Conversion Funnels & Demo Booking         • Server State Cache & Mutators (TanStack Query)           │
│ • Enterprise Trust & Regulatory Proof       • Visual Canvas & Workflows (@xyflow/react)                │
└───────────────────────────────┬────────────────────────────────────────┬───────────────────────────────┘
                                │                                        │
           Server Actions / HTTPS Public API           Typed REST API / WSS Gateway / WebRTC RTP
                                │                                        │
                                ▼                                        ▼
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                              BACKEND CONTROL PLANE & MEDIA CLUSTER                                     │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Django Ninja Control Plane                  LiveKit Media Cluster         Lago & External Gateways     │
│ • Canonical `Interaction` Engine            • WebRTC Audio Rooms          • Lago Metering & Rating     │
│ • Deterministic Routing & WFM               • Silero VAD / STT / TTS      • Paystack / Stripe Rails    │
│ • Transactional Outbox & Audit              • Dual-Track Egress (S3)      • BYOC Telecom Carriers      │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘

```

### Core Architecture Directives

1. **Zero Durable Business Logic in the Browser:** The frontend never determines routing queues, assesses four-eyes quorum approvals, or calculates mid-cycle seat proration. It surfaces backend evaluations and dispatches typed commands.


2. **Strict Server-Client State Partitioning:**
* **Server State (TanStack Query):** Remote domain records (interactions, queues, customers, audit logs, invoices).


* **Client UI State (Zustand):** Local ephemeral state (active softphone track states, multi-tab layout toggles, canvas viewport zoom, uncommitted draft filters).




3. **Dedicated Real-Time Plane Separation:**
* **Signaling & Operational Events:** Single authenticated WebSocket (`/ws/v1/workspace`) managing presence heartbeats, call offers, queue snapshots, and toast notifications.
* **Media Streaming:** Direct WebRTC peer connections to the LiveKit Media Server Cluster (`livekit-client` + `@livekit/components-react`).





---

## 2. Multi-Persona Information Architecture & Route Map

```
/ (Root)
│
├── (marketing)
│   ├── /                                       Enterprise Home (Positioning, Trust, Interactive Preview)
│   ├── /solutions/fintech                      Disputes, High-Risk Mutations & Core Banking Integrations
│   ├── /solutions/contact-centres              Omnichannel WFM, Resilient SIP, & Zero-Abandonment Callbacks
│   ├── /platform/voice-ai                      Sub-Second LiveKit Voice Runtime, VAD & Dialect Grounding
│   ├── /platform/workflows                     Visual Workflow Builder & Governance Engine
│   ├── /platform/security                      NDPA Data Residency, Four-Eyes Controls & Auditability
│   ├── /pricing                                Lago Seat Licensing & Paystack Usage Wallet Overview
│   └── /book-demo                              Enterprise Lead Qualification & Calendar Handoff
│
├── (auth)
│   ├── /login                                  Work Email & Password Authentication
│   ├── /mfa-verify                             WebAuthn / TOTP Second-Factor Verification
│   ├── /select-organisation                    Tenant Workspace Switcher (Multi-Tenant Selector)
│   └── /accept-invite                          Team Onboarding & Credential Initialization
│
└── (console) ── Layout: Persistent Audio Shell + Role-Gated Navigation
    │
    ├── /app                                    Role-Aware Executive / Personal Dashboard
    │
    ├── /app/workspace                          [Frontline Agent]
    │   ├── /omnichannel                        Unified Desktop: Softphone, Screen-Pop & WhatsApp Inbox
    │   ├── /history                            Agent Interaction Timeline & Personal Recording Archive
    │   └── /performance                        Personal SLA Adherence, QA Scores & ACW Duration Metrics
    │
    ├── /app/supervisor                         [Supervisor & QA Lead]
    │   ├── /queues                             Real-Time Queue Health Matrix (Depth, SLA, Wait Times)
    │   ├── /agents                             Agent Presence Grid, Heartbeats & Remote State Overrides
    │   ├── /qa-studio                          Dual-Track Media Player, Synced Transcript & Scorecards
    │   └── /approvals                          High-Risk Action Inbox (Four-Eyes Financial Governance)
    │
    ├── /app/designer                           [CX Designer & Workflow Architect]
    │   ├── /voice-agents                       Voicebot Personas, Nova-2 Tuning, Accents & Tool Catalog
    │   ├── /voice-agents/[id]                  Version Snapshot Manager, Prompt Editor & Test Sandbox
    │   ├── /workflows                          Visual DAG List & Deployment Versions
    │   ├── /workflows/[id]                     @xyflow/react Canvas, AST Validator & Execution Tracing
    │   └── /campaigns                          Outbound Progressive Diallers, Schedules & NCC DND Scrubber
    │
    ├── /app/developer                          [Technical Integrator]
    │   ├── /api-keys                           Public Scoped API Token Generator (ABAC Scopes)
    │   ├── /webhooks                           Subscription Endpoints, HMAC Secrets & Delivery Metrics
    │   ├── /webhooks/dlq                       Dead-Letter Queue Inspector & Manual Replay Engine
    │   └── /traces                             OpenTelemetry Distributed Trace & Correlation ID Explorer
    │
    └── /app/settings                           [Tenant Admin & Finance Director]
        ├── /organisation                       CAC Verification, Branding, Timezones & Operating Hours
        ├── /team                               RBAC Memberships, Skill Assignments & Delivery Modes
        ├── /telephony                          BYOC SIP Trunks, E1 Interconnects, DID Allocator & CPS
        ├── /billing                            Lago Metered Subscriptions, Invoices & Paystack Wallet
        └── /compliance                         NDPA Retention Policies, PII Rules & Immutable Audit Trail

```

---

## 3. Monorepo Package Topology (`kora-cx-web`)

The frontend is structured as a pnpm workspace, enforcing boundary encapsulation between UI primitives, typed API contracts, and application logic.

```text
kora-cx-web/
├── apps/
│   └── web/                                  # Next.js 15+ App Router Application
│       ├── src/
│       │   ├── app/                          # File-system Routing Shell (RSC by default)
│       │   ├── features/                     # Domain-Driven Functional Modules
│       │   │   ├── agent-workspace/          # Softphone, Screen-Pop, ACW & WhatsApp Inboxes
│       │   │   ├── supervisor/               # Live Queue Grid, Audio Studio, Scorecard Forms
│       │   │   ├── workflow-designer/        # @xyflow/react Canvas, Custom Nodes, AST Inspector
│       │   │   ├── voice-designer/           # Persona Editor, Prompt Versioning, Testing Drawer
│       │   │   ├── approvals/                # Separation of Duties Action Cards, Ledger Review
│       │   │   ├── developer-platform/       # API Key Dialogs, Webhook Inspector, DLQ Table
│       │   │   ├── billing/                  # Lago Wallet Top-up, Paystack Modal, Invoices
│       │   │   └── campaigns/                # Progressive Dialler Setup, Audience Uploaders
│       │   ├── components/                   # Cross-feature Composed Components
│       │   │   ├── layout/                   # Console Shell, Sidebar, TopBar, Command Palette
│       │   │   └── shared/                   # PII-Masked Field, Connection Badge, Status Tag
│       │   ├── hooks/                        # Custom Global React Hooks
│       │   ├── stores/                       # Ephemeral Zustand Stores
│       │   └── lib/                          # Client Auth, Cookies, LiveKit Client, Telemetry
│       └── public/                           # Static Assets, Audio Chimes, Branding
│
├── packages/
│   ├── ui/                                   # Shared Design System (Tailwind + shadcn Primitives)
│   │   ├── src/components/                   # Button, Dialog, Select, Dropdown, Table, Input
│   │   ├── src/tokens/                       # Semantic Color Palettes, Radii, Typography
│   │   └── tailwind.config.ts                # Base Tailwind Preset
│   │
│   ├── api-client/                           # Generated Type-Safe Backend Gateway
│   │   ├── src/generated/schema.ts           # Auto-generated Types from Django Ninja OpenAPI
│   │   ├── src/client.ts                     # Configured openapi-fetch Instance
│   │   └── src/hooks/                        # Base TanStack Query Factories
│   │
│   ├── config/                               # Shared Tooling Configurations
│   │   ├── eslint/                           # Strict ESLint Flat Configs
│   │   └── typescript/                       # tsconfig.base.json (Strict ESM)
│   │
│   └── test-utils/                           # Test Mocks, LiveKit Stubs, Query Wrappers
│
├── pnpm-workspace.yaml
├── package.json
└── turbo.json

```

---

## 4. State Management & Real-Time Media Architecture

```
                                  BROWSER WINDOW RUNTIME
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              Next.js Shell Root Provider                               │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  TanStack Query Client Provider (Cache: remote data, staleTime: 30s)[cite: 1]                 │
│    │                                                                                   │
│    ├── WebSocket Gateway Client (`/ws/v1/workspace`)                                   │
│    │     • Manages persistent JSON RPC channel[cite: 1]                                     │
│    │     • 10s Heartbeat loop renewing Redis 30s lease                               │
│    │     • Invalidation dispatcher ──► Triggers `queryClient.invalidateQueries(...)`   │
│    │                                                                                   │
│    ├── LiveKit Room Context Provider (`livekit-client`)                                │
│    │     • Subscribed Audio Tracks (Agent Softphone, Whisper Bus)                  │
│    │     • Network Quality Telemetry (RTT, Jitter, Packet Loss)                       │
│    │                                                                                   │
│    └── Ephemeral Client Stores (Zustand)                                               │
│          ├── `usePresenceStore`      ──► Local agent operational state & reasons     │
│          ├── `useInteractionStore`   ──► Active calls, WhatsApp tabs, ACW timer[cite: 1]   │
│          ├── `useSoftphoneStore`     ──► Audio device bindings, Mute, Hold, DTMF[cite: 1]  │
│          └── `useInterventionStore`  ──► Supervisor Monitor/Whisper/Barge token      │
└────────────────────────────────────────────────────────────────────────────────────────┘

```

### 4.1 Zustand Store Specifications

#### `usePresenceStore`

```typescript
interface PresenceStore {
  state: "offline" | "available" | "ringing" | "busy" | "after_call_work" | "break" | "away";
  reasonCode: string;
  deliveryMode: "webrtc" | "sip_device" | "pstn_forward";
  heartbeatHealthy: boolean;
  setPresence: (state: PresenceStore["state"], reason?: string) => Promise<void>;
  setDeliveryMode: (mode: PresenceStore["deliveryMode"]) => void;
  reportHeartbeatAck: () => void;
}

```

#### `useInteractionStore`

```typescript
interface InteractionStore {
  activeVoiceId: string | null;
  activeWhatsAppIds: string[];
  selectedChatId: string | null;
  acwTimerSeconds: number;[cite: 1]
  screenPopContext: ScreenPopData | null;[cite: 1]
  setVoiceInteraction: (interactionId: string, context: ScreenPopData) => void;[cite: 1]
  clearVoiceInteraction: () => void;
  openWhatsAppTab: (threadId: string) => void;
  closeWhatsAppTab: (threadId: string) => void;
}

```

#### `useSoftphoneStore`

```typescript
interface SoftphoneStore {
  isMuted: boolean;
  isOnHold: boolean;
  selectedInputDevice: string;
  selectedOutputDevice: string;
  packetLossPercent: number;
  roundTripTimeMs: number;
  dtmfBuffer: string;
  sendDtmfTone: (digit: string) => Promise<void>;
  toggleMute: () => Promise<void>;
  toggleHold: () => Promise<void>;
}

```

---

## 5. Deep Operational Feature Specifications

### 5.1 Frontline Agent Omnichannel Workspace (`/app/workspace/omnichannel`)

The frontline interface provides a continuous audio environment that lets agents handle active calls alongside up to three concurrent WhatsApp threads without dropped frames.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ TOP BAR: Kora CX | Status: [ AVAILABLE ▼ (01:24:12) ] | Audio: [ WebRTC (42ms RTT) ▼ ] | User: Ibrahim │
├──────────────────────────────────┬──────────────────────────────────────┬──────────────────────────────┤
│ 1. QUEUE & CHAT ROSTER (Left)    │ 2. ACTIVE INTERACTION STAGE (Center) │ 3. SCREEN-POP CONTEXT (Right)│
│ Width: 320px                     │ Width: Flex-1                        │ Width: 380px                 │
│                                  │                                      │                              │
│ [Search Queues / Conversations]  │ ┌──────────────────────────────────┐ │ CUSTOMER: Babatunde Adeleke  │
│                                  │ │ ACTIVE LEG: Inbound Voice Call   │ │ Phone: +234 802 345 6789     │
│ ── Active Voice (1/1) ────────── │ │ Caller: +234 802 345 6789 (02:45)│ │ KYC: Tier 3 Bank Verified    │
│ (•) Babatunde A. (In-Progress)   │ ├──────────────────────────────────┤ │ Verification: [ OTP CLEARED ]│[cite: 1]
│                                  │ │ [Mute] [Hold] [Transfer] [Keypad]│ ├──────────────────────────────┤
│ ── Active WhatsApp Chats (2/3) ─ │ │         [ END INTERACTION ]      │ │ AI HANDOFF SUMMARY           │[cite: 1]
│ [•] Chidinma O. (Wait: 00:42)    │ └──────────────────────────────────┘ │ Intent: Failed Transfer      │
│ [•] Musa Bello (Active: 04:15)   │                                      │ Details: ₦45,000 to GTBank.  │
│                                  │ ── Live Speech-to-Text Stream ────── │ Verified Ref: TRX-9921       │
│ ── Inbound Offers (In-Flight) ── │ [02:30] Customer: "I tried sending   │ Status: REVERSED ON SWITCH   │
│ [!] Incoming Call: Payments      │  money, but it debited twice."       ├──────────────────────────────┤
│     [ ACCEPT ]   [ REJECT ]      │ [02:38] Agent: "I can see the        │ RECENT INTERACTION TIMELINE  │
│     (Timer: 18s)              │  reversal log right here for you."   │ • WhatsApp (Yesterday): 404  │[cite: 1]
│                                  │                                      │ • Voice Call (4 days ago): AC│
└──────────────────────────────────┴──────────────────────────────────────┴──────────────────────────────┘

```

#### Behavioral UX Requirements

* **Persistent Audio Dock:** Call audio runs in a singleton provider outside the route view tree. Navigating between `/app/workspace/omnichannel` and `/app/workspace/history` does not interrupt the WebRTC audio track.
* **Network Quality Monitor & Fallback Prompt:** If audio packet loss exceeds 5% or round-trip time (RTT) exceeds 250 ms for over 10 seconds, the softphone surfaces an alert banner:
> *"Network connection degraded (Packet loss: 6.2%). Switch audio to Hardware SIP Deskphone or Mobile Forward (+23480...)?"*


* **Dual-Channel Multitasking:** When an incoming WhatsApp message arrives while the agent is on a call, clicking the chat card switches the center console to the WhatsApp thread without muting the caller's audio track.


* **Mandatory Wrap-Up (After-Call Work):** Disconnecting a call shifts the workspace into `WRAP_UP` mode. The agent cannot re-enter the `AVAILABLE` pool until submitting an outcome disposition code and confirming the AI-generated interaction summary.



---

### 5.2 Supervisor Console & QA Media Studio (`/app/supervisor/*`)

Supervisors need to monitor queue health in real time, listen in on active calls, and review evaluation scorecards.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ QUEUE REAL-TIME MATRIX: /app/supervisor/queues | Filter: All Queues | Health: NORMAL                   │
├────────────────────┬───────────┬──────────────┬────────────┬─────────────┬─────────────┬───────────────┤
│ Queue Name         │ Enqueued  │ Longest Wait │ Agents On  │ Active Call │ SLA Target  │ Achieved SLA  │
├────────────────────┼───────────┼──────────────┼────────────┼─────────────┼─────────────┼───────────────┤
│ Inbound Payments   │ 4 calls   │ 00:38        │ 12 Online  │ 8 In-Call   │ 80% in 30s  │ 88.4% (Good)  │
│ Dispute Escalation │ 1 calls   │ 01:12        │ 4 Online   │ 3 In-Call   │ 80% in 60s  │ 74.2% (Risk)  │
│ High-Net-Worth VIP │ 0 calls   │ 00:00        │ 3 Online   │ 1 In-Call   │ 95% in 15s  │ 98.1% (Good)  │
└────────────────────┴───────────┴──────────────┴────────────┴─────────────┴─────────────┴───────────────┘

```

#### Real-Time Call Intervention Studio (`/app/supervisor/intervene`)

Clicking an active agent call row opens the intervention modal, which issues scoped LiveKit tokens for call monitoring:

```
┌────────────────────────────────────────────────────────┐
│ SUPERVISOR CALL INTERVENTION: Ibrahim Aliyu (Ext 104)  │
├────────────────────────────────────────────────────────┤
│ Caller: +234 803 123 4567 | Duration: 04:12           │
│ Linked Room: call_7a8f9b2c                             │
├────────────────────────────────────────────────────────┤
│ [1] SILENT MONITOR                                     │
│     Receive audio only. Participant is hidden in room. │
│     Caller and frontline agent hear nothing.           │
│                                                        │
│ [2] WHISPER COACHING                                   │
│     Publish audio to agent headset only.               │
│     Supervisor coaches agent; caller hears silence.    │
│                                                        │
│ [3] BARGE-IN CONFERENCE                                │
│     Bridge into room audio mix as a 3-way call.        │
│     All parties hear the supervisor.                   │
│                                                        │
│ [4] INTERCEPT & TAKEOVER                               │
│     Disconnect frontline agent; reassign customer leg  │
│     directly to supervisor.                            │
└────────────────────────────────────────────────────────┘

```

#### Dual-Track QA Media Studio (`/app/supervisor/qa-studio/[id]`)

Provides synchronized playback of stereo call recordings and line-by-line scorecard evaluation:

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ QA STUDIO: /app/supervisor/qa-studio/call_7a8f9b2c                                                     │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ [► PLAY] 02:14 / 05:40   Stereo Track: [L: Customer | R: Agent]   Playback Speed: [ 1.0x | 1.2x | 1.5x] │
│ Waveform: |||||l||||||||||||l||||l||||||||||||||||||||||||||||||||||||l|||||||||||||||                 │
├────────────────────────────────────────┬───────────────────────────────────────────────────────────────┤
│ SYNCHRONIZED DIALOGUE TRANSCRIPT       │ QA EVALUATION SCORECARD                                       │
│                                        │ Rubric: Standard Dispute QA v2 | Max: 100                     │
│ [00:04] Agent: "Thank you for calling  ├───────────────────────────────────────────────────────────────┤
│ Kora support. My name is Ibrahim."     │ 1. Mandatory Identity Verification Cleared?                   │
│                                        │    (•) Yes (+10)   ( ) No (0)                                 │[cite: 1]
│ [00:12] Customer: "I made a transfer   │                                                               │
│ to my GTBank account, but the money    │ 2. Professional Tone & Empathy Exhibited?                     │
│ never reflect."                        │    (•) Exceeded (+20)  ( ) Met (+15)  ( ) Unmet (0)           │
│                                        │                                                               │
│ [00:22] Agent: "I understand how       │ 3. Accurate Policy Quoted (No Hallucinations)?                │
│ stressful that is. Let me verify your  │    (•) Verified (+30)  ( ) Incorrect Terms (0)                │
│ details and pull up the switch log."   │                                                               │
│                                        │ 4. Proper After-Call Documentation & Wrap-up?                 │
│ [01:45] System: [ID_REDACTED] cleared  │    (•) Complete (+20)  ( ) Incomplete (0)                     │
│ via SMS OTP challenge.                 ├───────────────────────────────────────────────────────────────┤
│                                        │ Evaluator Notes:                                              │
│ [02:10] Agent: "The transaction        │ "Prompt ID&V verification; accurate switch reversal timeline."│
│ reference is TRX-9921. It was reversed │                                                               │
│ back to your balance."                 │ [ SUBMIT AUDITED EVALUATION ]                                 │
└────────────────────────────────────────┴───────────────────────────────────────────────────────────────┘

```

---

### 5.3 Visual Customer Workflow Builder (`/app/designer/workflows/[id]`)

Built using `@xyflow/react` as an interactive DAG canvas, with node configuration drawers, testing sandboxes, and Tarjan cycle validation.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ WORKFLOW BUILDER: "Inbound Dispute Routing & High-Risk Callback DAG" [Status: PUBLISHED v3]           │
├────────────────────┬────────────────────────────────────────────────────────────┬──────────────────────┤
│ NODE PALETTE       │ DRAG-AND-DROP WORKFLOW CANVAS                              │ NODE CONFIGURATION   │
│                    │                                                            │                      │
│ ── Triggers ────── │  ┌────────────────────────┐                                │ Node: [ ai_classify ]│
│ [•] Inbound Call   │  │ Trigger: Voice Ingress │                                │                      │
│ [•] WhatsApp Msg   │  └───────────┬────────────┘                                │ Label: Detect Intent │
│                    │              ▼                                             │                      │
│ ── Logic & Flow ── │  ┌────────────────────────┐                                │ Model: gpt-4o-mini   │
│ [•] Condition      │  │ Node: Detect Intent    │                                │ Confidence Cutoff:   │
│ [•] Set Variable   │  │ (AI Classification)    │                                │ 0.75                 │
│ [•] Wait / Timer   │  └───────────┬────────────┘                                │                      │
│                    │              ├─────────────────────────────┐               │ Branches:            │
│ ── Actions ─────── │              │ (Intent == 'dispute')       │ (Default)     │ 1. `intent==dispute` │
│ [•] Query Entity   │              ▼                             ▼               │    ──► Run ID&V      │
│ [•] Run ID&V Gate  │  ┌────────────────────────┐   ┌─────────────────────────┐  │ 2. `intent!=dispute` │
│ [•] Route to Queue │  │ Node: Challenge OTP    │   │ Node: Route to Support  │  │    ──► General Queue │
│ [•] High-Risk Act  │  │ (SMS Verification)     │   │ Queue (Skills: General) │  │                      │
│                    │  └───────────┬────────────┘   └─────────────────────────┘  │ [ Test Node Sandbox ]│
│ ── Terminal ────── │              ▼                                             │ [ Save Changes ]     │
│ [•] End Call       │  ┌────────────────────────┐                                │                      │
│ [•] Handoff Agent  │  │ Node: Route to Tier 2  │                                │                      │
│                    │  │ Queue (Skills: Disputes│                                │                      │
│                    │  └────────────────────────┘                                │                      │
└────────────────────┴────────────────────────────────────────────────────────────┴──────────────────────┘

```

#### Canvas Architecture Rules

1. **Node Custom Components:** Every node renders as a typed React component (`TriggerNode`, `AiClassifyNode`, `IdvGateNode`, `ToolNode`, `RouteNode`, `WaitNode`, `ApprovalNode`, `EndNode`).
2. **Real-Time Edge Validation:** As edges connect, the client checks against Tarjan's strongly connected components algorithm to prevent infinite loops.
3. **Server Validation Sync:** Clicking `[Validate]` sends the serialized graph to `/api/v1/workflows/{id}/versions/{ver}/validate`. Any server validation error maps directly to the specific `node_id` or `edge_id` and displays as an inline red error badge on the canvas.
4. **Immutable Snapshot Publication:** Publishing converts the draft to an immutable version record. Active calls remain bound to their starting version; newly created interactions use the new version.

---

### 5.4 Multi-Party Approvals & Financial Governance (`/app/supervisor/approvals`)

Enforces the four-eyes principle for high-risk operations like card reversals, account unfreezes, and fee waivers.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ HIGH-RISK APPROVAL INBOX: /app/supervisor/approvals | Filter: Pending Sign-Off                         │
├──────────────┬──────────────────┬─────────────┬─────────────┬────────────────┬─────────────────────────┤
│ Request ID   │ Action Type      │ Amount      │ Initiator   │ Customer       │ Required Quorum         │
├──────────────┼──────────────────┼─────────────┼─────────────┼────────────────┼─────────────────────────┤
│ req_8812     │ Customer Refund  │ ₦45,000.00  │ Agent Chidi │ Babatunde A.   │ Supervisor + Finance    │
│ req_8819     │ Account Unfreeze │ ₦0.00       │ Bot (Auto)  │ Chioma Okonjo  │ Compliance Lead Only    │
│ req_8824     │ Demurrage Waiver │ ₦12,500.00  │ Agent Musa  │ Tunde Fashola  │ Supervisor Only         │
└──────────────┴──────────────────┴─────────────┴─────────────┴────────────────┴─────────────────────────┘

```

#### Financial Evidence Detail Drawer (`/app/supervisor/approvals/[id]`)

```
┌────────────────────────────────────────────────────────┐
│ FINANCIAL ACTION REVIEW: #req_8812                     │
├────────────────────────────────────────────────────────┤
│ Type: Card Reversal / Refund   Amount: ₦45,000.00 NGN  │
│ Entity Reference: TRX-9921 (Interswitch Switch Trace)  │
│ Initiator: Agent Chidi Nwosu (14 Oct 2026 14:10 WAT)   │
├────────────────────────────────────────────────────────┤
│ COMPLIANCE & EVIDENCE SUMMARY                          │
│ • Identity Verification: Confirmed via SMS OTP challenge│[cite: 1]
│ • Customer Frustration Index: High (Repeat contact)   │
│ • Linked Call Audio: [► Play Recording (03:14)]        │
├────────────────────────────────────────────────────────┤
│ SEPARATION OF DUTIES ENFORCEMENT                       │
│ Rule: Initiator cannot approve their own submission.   │
│ Your Role: Supervisor (Eligible to Sign)               │
│                                                        │
│ Approvals Required:                                    │
│ [X] Level 1: Supervisor Sign-off (Pending Your Review) │
│ [ ] Level 2: Finance Director Sign-off                 │
├────────────────────────────────────────────────────────┤
│ Rejection Reason / Approval Notes:                     │
│ [ "Verified switch reversal failure log with GTBank" ] │
│                                                        │
│ [ REJECT REQUEST ]                 [ APPROVE & SIGN ]  │
└────────────────────────────────────────────────────────┘

```

#### Ambiguous State Indicator (`UNKNOWN` / `RECONCILED`)

If an external core banking gateway times out during execution, the UI shifts into an amber warning state:

> **Status: UNKNOWN (Indeterminate Ledger State)**
> *"The remote banking switch did not respond within the 5.0s timeout budget. The platform has locked this action against manual retries. The asynchronous reconciliation daemon is polling the ledger status."*

Once confirmed, the UI automatically updates to **RECONCILED (SUCCEEDED)** via WebSocket.

---

### 5.5 Tenant Administration, Billing & Compliance (`/app/settings/*`)

Administrators use this view to manage subscriptions, prepaid usage wallets, telecom trunks, and compliance settings.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ SETTINGS: /app/settings/billing | Workspace: "PayDirect Microfinance Bank (NGN)"                       │
├──────────────────────────┬──────────────────────────┬──────────────────────────┬───────────────────────┤
│ Active Seats: 42 Agents  │ Lago Invoiced MTD:       │ Prepaid Credit Wallet:   │ Auto-Recharge Status: │
│ 6 Supervisors | 2 Admins │ ₦412,450.00[cite: 1]           │ ₦18,240.50 [ HEALTHY ]   │ [ ENABLED: ₦25,000 ]  │[cite: 1]
├──────────────────────────┴──────────────────────────┴──────────────────────────┴───────────────────────┤
│ PREPAID USAGE WALLET & MARGINAL INFRASTRUCTURE CHARGES (POWERED BY LAGO & PAYSTACK)                    │
│                                                                                                        │
│ Auto-Recharge Policy: When balance drops below [ ₦5,000.00 ], charge stored card via Paystack         │
│ for [ ₦25,000.00 ].                                                   [ UPDATE POLICY ]                │[cite: 1]
│                                                                                                        │
│ Stored Payment Method: Mastercard ending in 4112 (Expires: 11/28)    [ UPDATE PAYMENT METHOD ]         │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ NIGERIA DATA PROTECTION ACT (NDPA 2023) RETENTION POLICY                                               │
│                                                                                                        │
│ Call Recording Retention Ceiling: [ 90 Days ▼ ] (Expired binaries purged permanently from S3)    │
│ Transcript PII Scrubbing: [ ENABLED ] (Masks 11-digit BVN/NIN, 16-digit PANs, and 4-digit PINs)       │
│ National DND Filtering: [ ENABLED ] (Scrub outbound campaigns against NCC 2442 registry)              │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘

```

---

### 5.6 Developer Platform, Webhooks & DLQ Studio (`/app/developer/*`)

Provides API key management, webhook delivery observability, and dead-letter queue (DLQ) inspection and replay.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ DEVELOPER PLATFORM: /app/developer/webhooks/dlq | Filter: Dead-Lettered Deliveries                     │
├────────────────┬───────────────────────────┬──────────────┬────────────┬──────────────────────────────┤
│ Delivery ID    │ Event Topic               │ Target URL   │ Failures   │ Actions                      │
├────────────────┼───────────────────────────┼──────────────┼────────────┼──────────────────────────────┤
│ dlq_01H8X92... │ high_risk_action.succeeded│ api.bank.ng  │ 5 / 5 Max  │ [ Inspect Payload ] [ REPLAY]│[cite: 1]
│ dlq_01H8Y11... │ interaction.completed     │ crm.bank.ng  │ 5 / 5 Max  │ [ Inspect Payload ] [ REPLAY]│[cite: 1]
└────────────────┴───────────────────────────┴──────────────┴────────────┴──────────────────────────────┘

```

#### Payload Inspector & Replay Modal (`/app/developer/webhooks/dlq/[id]`)

```
┌────────────────────────────────────────────────────────┐
│ WEBHOOK DELIVERY INSPECTION: #dlq_01H8X92...           │
├────────────────────────────────────────────────────────┤
│ Event Topic: `high_risk_action.succeeded`              │
│ Target: https://api.paydirect.ng/v1/integrations/kora  │
│ Timestamp: 14 Oct 2026 14:32:27 WAT                    │
├────────────────────────────────────────────────────────┤
│ OUTBOUND HEADERS DISPATCHED:                           │
│ X-Kora-Signature: t=1728945147,v1=52f92f7ae8e4a9e5...  │[cite: 1]
│ X-Correlation-ID: corr_8f7b3a9c-4e2d-41a8-8b01...     │[cite: 1]
│ X-Kora-Delivery: dlq_01H8X92...                       │
├────────────────────────────────────────────────────────┤
│ REMOTE RECEIVER RESPONSE:                              │
│ HTTP Status: 504 Gateway Timeout (Duration: 5,002 ms)  │
│ Response Body: "upstream request timeout to ledger"    │
├────────────────────────────────────────────────────────┤
│ [ CLOSE ]                         [ TRIGGER REPLAY NOW]│[cite: 1]
└────────────────────────────────────────────────────────┘

```

---

## 6. Implementation Dependencies & Workspace Stack

The core dependencies for `apps/web/package.json`:

```json
{
  "name": "@koracx/web",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "next build",
    "start": "next start",
    "lint": "eslint . --max-warnings 0",
    "test": "vitest run",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "@hookform/resolvers": "^3.9.0",
    "@livekit/components-react": "^2.6.2",
    "@livekit/components-styles": "^1.1.4",
    "@radix-ui/react-alert-dialog": "^1.1.2",
    "@radix-ui/react-avatar": "^1.1.1",
    "@radix-ui/react-dialog": "^1.1.2",
    "@radix-ui/react-dropdown-menu": "^2.1.2",
    "@radix-ui/react-popover": "^1.1.2",
    "@radix-ui/react-select": "^2.1.2",
    "@radix-ui/react-slot": "^1.1.0",
    "@radix-ui/react-tabs": "^1.1.1",
    "@radix-ui/react-tooltip": "^1.1.3",
    "@tanstack/react-query": "^5.59.0",
    "@tanstack/react-table": "^8.20.5",
    "@tanstack/react-virtual": "^3.10.8",
    "@xyflow/react": "^12.3.1",
    "clsx": "^2.1.1",
    "date-fns": "^4.1.0",
    "livekit-client": "^2.5.7",
    "lucide-react": "^0.453.0",
    "motion": "^11.11.9",
    "next": "15.0.1",
    "openapi-fetch": "^0.13.0",
    "react": "19.0.0-rc-65e3b817-20241028",
    "react-dom": "19.0.0-rc-65e3b817-20241028",
    "react-hook-form": "^7.53.0",
    "recharts": "^2.13.0",
    "tailwind-merge": "^2.5.4",
    "tailwindcss-animate": "^1.0.7",
    "zod": "^3.23.8",
    "zustand": "^5.0.0"
  },
  "devDependencies": {
    "@koracx/api-client": "workspace:*",
    "@koracx/config": "workspace:*",
    "@koracx/ui": "workspace:*",
    "@playwright/test": "^1.48.1",
    "@testing-library/react": "^16.0.1",
    "@testing-library/user-event": "^14.5.2",
    "@types/node": "^22.7.5",
    "@types/react": "npm:types-react@19.0.0-rc.1",
    "@types/react-dom": "npm:types-react-dom@19.0.0-rc.1",
    "openapi-typescript": "^7.4.1",
    "postcss": "^8.4.47",
    "tailwindcss": "^3.4.14",
    "typescript": "^5.6.3",
    "vitest": "^2.1.3"
  }
}

```

---

## 7. Phased Implementation Roadmap & Definition of Done

```
Phase 0: Workspace Foundation & OpenAPI Generator (Weeks 1–2)
├── Initialize pnpm monorepo (`apps/web`, `packages/ui`, `packages/api-client`)[cite: 1]
├── Configure `openapi-typescript` sync against Django Ninja OpenAPI schema[cite: 1]
├── Establish shadcn design tokens (ink/navy, signal orange, semantic status colors)[cite: 1]
└── Output: Typed API client package and clean Next.js 15+ shell[cite: 1]

Phase 1: Marketing Conversion Site & Authentication Shell (Weeks 3–4)
├── Implement static marketing pages (`/`, `/solutions/*`, `/platform/*`, `/pricing`)[cite: 1]
├── Build qualification demo form with rate-limiting and CRM integration[cite: 1]
├── Implement secure cookie-based auth flow (`/login`, `/mfa-verify`, `/select-organisation`)[cite: 1]
└── Output: Live public marketing presence and authenticated dashboard layout[cite: 1]

Phase 2: Frontline Agent Omnichannel Desktop (Weeks 5–7)
├── Integrate LiveKit WebRTC softphone (`livekit-client` + persistent audio dock)[cite: 1]
├── Implement presence heartbeats, status transitions, and audio diagnostic alerts
├── Build screen-pop context panel and customer timeline viewer[cite: 1]
├── Implement dual-channel WhatsApp tab handling[cite: 1]
├── Build ACW wrap-up drawer and AI summary confirmation flow[cite: 1]
└── Output: Frontline agents can answer calls, multi-task on WhatsApp, and submit wrap-ups[cite: 1]

Phase 3: Supervisor Console & Quality Studio (Weeks 8–9)
├── Build real-time queue health matrix and agent status grid via WebSocket[cite: 1]
├── Implement call intervention controls (Silent Monitor, Whisper, Barge, Takeover)
├── Build QA Studio with dual-track audio player and synced transcript reader
├── Implement scorecard evaluation submission forms
└── Output: Supervisors can oversee queue health, coach agents live, and audit call quality[cite: 1]

Phase 4: Visual Workflow Builder & Voicebot Persona Studio (Weeks 10–12)
├── Build `@xyflow/react` drag-and-drop workflow canvas[cite: 1]
├── Implement client-side cycle validation using Tarjan's algorithm
├── Wire server validation error mapping to canvas nodes
├── Build voicebot persona editor (Deepgram models, African accents, prompt versions)
├── Implement live sandbox test call drawer[cite: 1]
└── Output: Designers can build, validate, and publish routing workflows and voicebot personas[cite: 1]

Phase 5: Financial Approvals, Campaigns, Billing & Developer Platform (Weeks 13–15)
├── Build four-eyes approval drawer with separation of duties enforcement
├── Implement Lago billing dashboard, Paystack wallet auto-recharge, and invoices[cite: 1]
├── Implement outbound campaign manager and NCC 2442 DND scrub uploaders
├── Build developer API key manager, webhook logs, and DLQ replay studio[cite: 1]
└── Output: Platform is production-ready for enterprise operations, billing, and compliance[cite: 1]

```

### Production Definition of Done (DoD)

* **Zero Client-Side Access Leaks:** Unprivileged roles cannot view financial approval queues, supervisor intervention buttons, or billing settings; access controls are verified by server sessions.


* **Audio Session Continuity:** Navigating across internal console pages maintains active WebRTC softphone audio tracks without drops or device reset events.
* **PII Redaction Display:** Transcripts and audit trails mask 11-digit BVN/NIN numbers, 16-digit card PANs, and OTPs on all frontend views in compliance with the NDPA.
* **Separation of Duties:** Financial approval buttons are disabled with explicit explanatory tooltips whenever the viewing supervisor was the original action initiator.
* **Type-Safe Contract Coverage:** 100% of API mutations and query hooks use TypeScript interfaces generated directly from the Django Ninja OpenAPI schema, with no manual type overrides.