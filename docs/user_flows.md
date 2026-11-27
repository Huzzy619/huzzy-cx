> **Target design, not current behaviour (note added 26 Nov 2026).** Parts of this are not built, including Whisper and Barge-In supervision. For what the app does today see the [README](../README.md#console) and the [UI audit](ui-ux-audit.md).

### 1. User Persona & Access Hierarchy Matrix

Kora CX partitions permissions, views, and workflows into five operational personas. Each persona has a tailored mental model, dashboard layout, and security boundary.

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       PERSONA WORKSPACE MATRIX                                          │
├────────────────────┬──────────────────────────────────────┬─────────────────────────────────────────────┤
│ User Persona       │ Primary Responsibility               │ Core Application Views                      │
├────────────────────┼──────────────────────────────────────┼─────────────────────────────────────────────┤
│ 1. Frontline Agent │ Real-time inbound/outbound calls,    │ • Unified Omnichannel Workspace (Softphone, │
│                    │ WhatsApp chats, wrap-up dispositions,│   Customer Screen-Pop, WhatsApp Tabs)       │
│                    │ and customer issue resolution.       │ • Personal Performance & ACW Metrics        │
├────────────────────┼──────────────────────────────────────┼─────────────────────────────────────────────┤
│ 2. Supervisor /    │ Queue health, live agent coaching,   │ • Live Queue Real-Time Matrix               │
│    QA Lead         │ real-time call intervention, QA      │ • Agent Status Roster & Remote State Switch │
│                    │ evaluations, and high-risk approvals.│ • Live Audio Studio (Listen/Whisper/Barge)  │
│                    │                                      │ • Quality Assurance Evaluation Studio       │
│                    │                                      │ • Multi-Party Approval Inbox                │
├────────────────────┼──────────────────────────────────────┼─────────────────────────────────────────────┤
│ 3. CX Designer /   │ Conversational AI personas, visual   │ • Voice Agent Persona Studio                │
│    Workflow Builder│ routing DAGs, and outbound campaign  │ • Visual Workflow Canvas (Drag-and-Drop)    │
│                    │ compliance management.               │ • Campaign Manager & NCC DND Scrubber       │
├────────────────────┼──────────────────────────────────────┼─────────────────────────────────────────────┤
│ 4. Org Admin /     │ Telephony trunks, Lago subscriptions,│ • Telephony & SIP Trunk Configuration       │
│    Finance Director│ Paystack billing wallets, roles, and │ • Prepaid Wallet & Billing Dashboard        │
│                    │ data compliance policies.            │ • Team Management & RBAC Permissions        │
│                    │                                      │ • NDPA Data Retention & Audit Policies      │
├────────────────────┼──────────────────────────────────────┼─────────────────────────────────────────────┤
│ 5. Developer /     │ Custom CRM connectors, API tokens,   │ • API Keys & Scopes Generator               │
│    Integrator      │ and webhook delivery observability.  │ • Webhook Egress Subscriptions & DLQ Replay │
│                    │                                      │ • Distributed Correlation Trace Explorer    │
└────────────────────┴──────────────────────────────────────┴─────────────────────────────────────────────┘

```

---

### 2. Global Identity, Onboarding & Workspace Provisioning Flow

This lifecycle handles self-serve onboarding, Corporate Affairs Commission (CAC) business verification for Nigerian compliance, and team provisioning.

```
[Landing Page / Invitation Link]
               │
               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Step 1: Authentication & Account Creation                               │
│ • Input: Work Email, Password, Full Name, Phone Number (+234...)        │
│ • Action: Dispatches 6-digit email confirmation code                    │
│ • Security: Enforces WebAuthn / TOTP MFA setup on first authentication  │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Step 2: Tenant Workspace Provisioning (Owner Path)                      │
│ • Organization Details: Company Name, Workspace Subdomain (`slug`)      │
│ • Regulatory Grounding: CAC Registration Number (RC/BN) for Nigeria     │
│ • Operating Currency: Nigerian Naira (NGN) default (or USD)             │
│ • System Creates: Initial Tenant, DB schema bindings, and Owner role   │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Step 3: Fast-Track Configuration Wizard                                 │
│ 1. Telephony Channel: Connect Twilio Trunk, BYOC SIP, or buy virtual DID│
│ 2. Digital Channel: Connect WhatsApp Business Account via Meta Cloud API│
│ 3. Prepaid Wallet: Charge initial top-up (₦25,000) via Paystack Checkout│
│ 4. Team Invites: Bulk CSV upload or email entry with assigned roles     │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │
                               ▼
         [Redirect to Persona Default Landing Page]

```

---

### 3. Persona UI Flows & Interaction Architecture

#### Flow A: Frontline Agent (Omnichannel Workspace)

The agent desktop balances softphone audio operations with concurrent digital messaging tabs, ensuring context is never lost during handoffs.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ TOP BAR: Kora CX | Status: [ AVAILABLE ▼ (01:24:12) ] | Audio: [ WebRTC (42ms RTT) ▼ ] | User: Ibrahim │
├──────────────────────────────────┬──────────────────────────────────────┬──────────────────────────────┤
│ 1. QUEUE & CHAT ROSTER (Left)    │ 2. ACTIVE INTERACTION STAGE (Center) │ 3. SCREEN-POP CONTEXT (Right)│
│                                  │                                      │                              │
│ [Search Queues / Conversations]  │ ┌──────────────────────────────────┐ │ CUSTOMER: Babatunde Adeleke  │
│                                  │ │ ACTIVE LEG: Inbound Voice Call   │ │ Phone: +234 802 345 6789     │
│ ── Active Voice (1/1) ────────── │ │ Caller: +234 802 345 6789 (02:45)│ │ KYC: Tier 3 Bank Verified    │
│ (•) Babatunde A. (In-Progress)   │ ├──────────────────────────────────┤ │ Verification: [ OTP CLEARED ]│
│                                  │ │ [Mute] [Hold] [Transfer] [Keypad]│ ├──────────────────────────────┤
│ ── Active WhatsApp Chats (2/3) ─ │ │         [ END INTERACTION ]      │ │ AI HANDOFF SUMMARY           │
│ [•] Chidinma O. (Wait: 00:42)    │ └──────────────────────────────────┘ │ Intent: Failed Transfer      │
│ [•] Musa Bello (Active: 04:15)   │                                      │ Details: ₦45,000 to GTBank.  │
│                                  │ ── Live Speech-to-Text Stream ────── │ Verified Ref: TRX-9921       │
│ ── Inbound Offers (In-Flight) ── │ [02:30] Customer: "I tried sending   │ Status: REVERSED ON SWITCH   │
│ [!] Incoming Call: Payments      │  money, but it debited twice."       ├──────────────────────────────┤
│     [ ACCEPT ]   [ REJECT ]      │ [02:38] Agent: "I can see the        │ RECENT INTERACTION TIMELINE  │
│                                  │  reversal log right here for you."   │ • WhatsApp (Yesterday): 404  │
│                                  │                                      │ • Voice Call (4 days ago): AC│
└──────────────────────────────────┴──────────────────────────────────────┴──────────────────────────────┘

```

##### Step-by-Step Agent Handling Workflow:

1. **Session Login & Audio Diagnostic:**
* Agent selects operational status: `AVAILABLE` (or break state with reason code).
* WebRTC audio diagnostic runs automatically: checks microphone permission, tests speakers, and checks packet loss. If packet loss exceeds 5%, the UI displays: *"Weak network detected. Switch to SIP Hardware Deskphone or Mobile PSTN Forward?"*


2. **Interaction Offer (In-Flight):**
* Incoming call or WhatsApp thread rings with a 20-second countdown visual ring timer.
* Agent clicks `[Accept]`. LiveKit bridges the audio track, and the center panel transitions to `IN_PROGRESS`.


3. **Screen-Pop Ingestion:**
* The right panel displays the caller's identity verification state, verified CRM order/transaction reference, and summary from the AI voicebot.


4. **Dual-Channel Multitasking:**
* Agent can click on background WhatsApp tabs (e.g., *Chidinma O.*) to type responses while keeping the customer on the voice line. The voice audio remains active in the background.


5. **Call Transfer / Escalation Modal:**
* Agent clicks `[Transfer]`:
* **Warm Transfer:** Selects target queue/agent $\rightarrow$ initiates consult leg $\rightarrow$ talks to receiving agent $\rightarrow$ clicks `[Complete Bridge]`.
* **Cold Transfer:** Instantly diverts call to target queue.




6. **After-Call Work (ACW) & Wrap-Up:**
* Customer hangs up. Softphone immediately locks into `WRAP_UP` state (ACW timer starts).
* Wrap-up drawer opens: AI-suggested disposition (`RESOLVED_FIRST_CONTACT`) and AI summary are pre-filled.
* Agent confirms or edits text, clicks `[Submit & Available]`, and the system resets agent presence to `AVAILABLE` in Redis.



---

#### Flow B: Supervisor & Quality Assurance Lead

Supervisors oversee queue bottlenecks, intervene on active calls, audit scorecard evaluations, and review financial approval queues.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ SUPERVISOR CONSOLE | QUEUE: Payments & Billing Support | Health: [ HEALTHY ] | Shift: Morning (WAT)   │
├──────────────────────────┬──────────────────────────┬──────────────────────────┬───────────────────────┤
│ Queue Depth: 3 Waiting   │ Longest Wait: 00:44      │ SLA: 89.2% (<30s Target) │ Abandonment: 1.4%     │
├──────────────────────────┴──────────────────────────┴──────────────────────────┴───────────────────────┤
│ LIVE AGENT ROSTER & INTERVENTION MATRIX                                                                │
├────────────────────┬───────────┬──────────┬──────────┬──────────────────┬──────────────────────────────┤
│ Agent Name         │ Presence  │ Duration │ Channel  │ Current Customer │ Real-Time Interventions      │
├────────────────────┼───────────┼──────────┼──────────┼──────────────────┼──────────────────────────────┤
│ Ibrahim Aliyu      │ BUSY      │ 06:14    │ Voice    │ Babatunde A.     │ [LISTEN]  [WHISPER]  [BARGE]   │
│ Ngozi Okafor       │ BUSY      │ 01:22    │ WhatsApp │ Musa Bello       │ [VIEW CHAT] [INTERCEPT]      │
│ Tunde Bakare       │ RINGING   │ 00:08    │ Voice    │ Chidinma O.      │ --                           │
│ Folake Adebayo     │ AVAILABLE │ 12:40    │ Idle     │ None             │ [FORCE REST BREAK]           │
│ Chidi Nwosu        │ BREAK     │ 24:10    │ Lunch    │ None             │ [SEND RETURN NOTICE]         │
└────────────────────┴───────────┴──────────┴──────────┴──────────────────┴──────────────────────────────┘

```

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ QUALITY ASSURANCE STUDIO & DUAL-TRACK MEDIA PLAYER                                                     │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Interaction: #call_7a8f9b2c | Agent: Ibrahim Aliyu | Channel: Voice | Date: 14 Oct 2026 14:32 WAT     │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ [► PLAY] 02:14 / 05:40  Volume: [██████]  Speed: [1.2x]  Track Separation: [ Left: Cust | Right: Agt ]│
│ Waveform: |||||l||||||||||||l||||l||||||||||||||||||||||||||||||||||||l|||||||||||||||                 │
├────────────────────────────────────────┬───────────────────────────────────────────────────────────────┤
│ SYNCHRONIZED DIALOGUE TRANSCRIPT       │ QA SCORECARD EVALUATION (Rubric: Fintech Inbound v2)          │
│                                        │ Current Score: 90 / 100 Points                                │
│ [00:04] Agent: "Thank you for calling  ├───────────────────────────────────────────────────────────────┤
│ Kora support. My name is Ibrahim."     │ 1. Customer Identity Verified Prior to Disclosures? (Pass/Fail)│
│                                        │    [•] Pass (+20)   [ ] Fail (0)                              │
│ [00:12] Customer: "I made a transfer   │                                                               │
│ to my GTBank account, it did not drop."│ 2. Professional Dialect & De-escalation Tone Met?             │
│                                        │    [ ] Poor (0)     [ ] Acceptable (10)   [•] Excellent (+20) │
│ [00:45] System: OTP Cleared via SMS.   │                                                               │
│                                        │ 3. Accurate Switch Policy Quoted (No Hallucinations)?         │
│ [02:10] Agent: "The transaction ref is │    [•] Fully Accurate (+40)               [ ] Policy Error (0)│
│ TRX-9921. It has been reversed."       │                                                               │
│                                        │ 4. Proper After-Call Documentation & Commitments Logged?      │
│                                        │    [ ] Incomplete   [•] Complete (+20)                        │
│                                        ├───────────────────────────────────────────────────────────────┤
│                                        │ Supervisor Coaching Notes:                                    │
│                                        │ "Solid de-escalation; verified OTP before disclosing switch." │
│                                        │ [ SUBMIT AUDITED QA SCORECARD ]                               │
└────────────────────────────────────────┴───────────────────────────────────────────────────────────────┘

```

##### Live Supervisor Interventions:

* **Silent Monitoring:** Supervisor clicks `[Listen]`. System mints a scoped LiveKit token (`can_publish = False`, `hidden = True`). Supervisor hears both legs in real time. Neither agent nor caller is notified.
* **Whisper Coaching:** Supervisor clicks `[Whisper]`. Microphone publishes audio track mapped *only* to the frontline agent's headset. The supervisor coaches the agent through a dispute; the customer hears silence on that track.
* **Barge-In (Tri-Party Conference):** Supervisor clicks `[Barge]`. The supervisor's audio is patched into the main room, turning the session into a 3-way conference.
* **Takeover (Interception):** Supervisor clicks `[Intercept]`. System removes the frontline agent from the LiveKit room, transfers call control to the supervisor, and puts the frontline agent back into `AFTER_CALL_WORK`.

---

#### Flow C: CX Designer & Workflow Architect

CX Designers configure voicebot personas and build customer routing journeys using a drag-and-drop DAG canvas.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ VISUAL WORKFLOW BUILDER: "Inbound Dispute Routing & High-Risk Callback DAG" [Status: PUBLISHED v3]    │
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

##### Step-by-Step Workflow Publication:

1. **Canvas Assembly:** Designer drags trigger, condition, tool execution, and queue routing nodes onto the canvas, wiring output ports to input ports.
2. **Deterministic Validation Gate:** Designer clicks `[Validate Graph]`. The system checks:
* Graph must have a start trigger and terminal node.
* Runs Tarjan's algorithm to verify the graph contains no cycles or loops.
* Confirms referenced queues, tools, and connectors exist within the tenant.


3. **Draft Sandbox Run:** Designer inputs mock call variables (`phone: +23480..., intent: dispute`) to step through node executions and observe variable mutations.
4. **Immutable Version Publish:** Designer clicks `[Publish v4]`. The graph is locked and timestamped in PostgreSQL. Active calls continue running on v3; all new inbound calls immediately route through v4.

---

#### Flow D: Tenant Administrator & Finance Director

Administrators manage carrier SIP trunks, configure role-based access control, track prepaid credit wallets, and review billing invoices.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ TENANT SETTINGS & FINANCIAL OVERVIEW | Workspace: "PayDirect Microfinance Bank (NGN)"                  │
├──────────────────────────┬──────────────────────────┬──────────────────────────┬───────────────────────┤
│ Active Seats: 42 Agents  │ Lago Invoiced MTD:       │ Prepaid Credit Wallet:   │ Auto-Recharge Status: │
│ 6 Supervisors | 2 Admins │ ₦412,450.00              │ ₦18,240.50 [ HEALTHY ]   │ [ ENABLED: ₦25,000 ]  │
├──────────────────────────┴──────────────────────────┴──────────────────────────┴───────────────────────┤
│ 1. PREPAID WALLET & MARGINAL INFRASTRUCTURE CHARGES (PAYSTACK POWERED)                                 │
│                                                                                                        │
│ Auto-Recharge Rule: When wallet balance drops below [ ₦5,000.00 ], automatically charge stored card   │
│ via Paystack for [ ₦25,000.00 ].                                                  [ UPDATE POLICY ]    │
│                                                                                                        │
│ Stored Payment Method: Mastercard ending in 4112 (Expires: 11/28)                 [ UPDATE PAYMENT ]   │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ 2. TELEPHONY TRUNKS & CARRIER PROVISIONING                                                             │
├──────────────────────┬────────────┬─────────────┬─────────────┬──────────────┬─────────────────────────┤
│ Trunk Name           │ Provider   │ Direction   │ Max Channel │ Status       │ Health Actions          │
├──────────────────────┼────────────┼─────────────┼─────────────┼──────────────┼─────────────────────────┤
│ MTN Primary SIP      │ BYOC (E1)  │ Dual (In/Out│ 30 Channels │ [ ACTIVE ]   │ [ Edit ]  [ Test Ping ] │
│ Airtel Secondary     │ BYOC (SIP) │ Inbound     │ 15 Channels │ [ ACTIVE ]   │ [ Edit ]  [ Test Ping ] │
│ Twilio Elastic Trunk │ CPaaS (US) │ Outbound    │ 10 Channels │ [ STANDBY ]  │ [ Edit ]  [ Test Ping ] │
└──────────────────────┴────────────┴─────────────┴─────────────┴──────────────┴─────────────────────────┘

```

##### Step-by-Step Multi-Party Approval Workflow:

1. **Approval Request Received:** Frontline agent submits a customer refund of ₦45,000.
2. **Inbox Notification:** A red badge counter increments on the supervisor's top navigation bar; an in-app toast notification appears: *"High-Risk Action Pending: Refund ₦45,000 for TRX-9921"*.
3. **Evidence Inspection:** Approver opens `/dashboard/approvals/req_8812` to review:
* Verification Status: Confirmed cleared via SMS OTP.
* Linked Interaction: Audio recording player and synced transcript.
* Ledger Reference: Core banking switch log confirmation.


4. **Separation of Duties Check:** If the approving user was also the initiator, the `[Approve]` button is disabled with an explanatory tooltip: *"Separation of Duties Violation: You cannot approve a request you initiated."*
5. **Decision Recorded:** Authorized supervisor clicks `[Approve]`. System logs IP, timestamp, and user ID, and dispatches the Celery execution task.

---

#### Flow E: Developer & Technical Integrator

Developers configure external REST API credentials, subscribe to webhook events, monitor payload delivery logs, and replay dead-lettered frames.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ DEVELOPER PLATFORM: Webhooks & Event Egress Engine                                                     │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Subscriptions: 2 Active | Deliveries Today: 14,290 | P99 Delivery Latency: 142ms | DLQ Events: 3       │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ ACTIVE WEBHOOK ENDPOINTS                                                                               │
│ 1. Core ERP Sync Endpoint: `https://api.paydirect.ng/v1/integrations/koracx`                          │
│    Subscribed Topics: `interaction.completed`, `high_risk_action.succeeded`                            │
│    Signing Secret: `whsec_9a8f7b...` [ Copy ]   Status: [ ACTIVE: 0 Failures ]                         │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ DEAD-LETTER QUEUE (DLQ) & REPLAY STUDIO                                                                │
├────────────────┬───────────────────────────┬──────────────┬────────────┬──────────────────────────────┤
│ Delivery ID    │ Event Topic               │ Last Status  │ Retries    │ Actions                      │
├────────────────┼───────────────────────────┼──────────────┼────────────┼──────────────────────────────┤
│ dlq_01H8X...   │ high_risk_action.succeeded│ HTTP 504 T/O │ 5 / 5 Max  │ [ Inspect ]  [ REPLAY NOW ]  │
│ dlq_01H8Y...   │ interaction.completed     │ HTTP 500 Err │ 5 / 5 Max  │ [ Inspect ]  [ REPLAY NOW ]  │
└────────────────┴───────────────────────────┴──────────────┴────────────┴──────────────────────────────┘

```

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ INSPECTING DELIVERY: #dlq_01H8X... | Event: `high_risk_action.succeeded`                               │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Headers Dispatched:                                                                                    │
│   X-Kora-Signature: t=1728945147,v1=52f92f7ae8e4a9e5c45b7381...                                        │
│   X-Correlation-ID: corr_8f7b3a9c-4e2d-41a8-8b01-e7a9c3d4f5b6                                         │
│   X-Kora-Delivery: dlq_01H8X...                                                                        │
│                                                                                                        │
│ Request Payload (JSON):                                                                                │
│ {                                                                                                      │
│   "event": "high_risk_action.succeeded",                                                              │
│   "timestamp": "2026-10-14T14:32:27Z",                                                                │
│   "data": {                                                                                            │
│     "request_id": "req_8812",                                                                          │
│     "action": "refund",                                                                                │
│     "amount": "45000.00",                                                                              │
│     "currency": "NGN",                                                                                 │
│     "entity_reference": "TRX-9921"                                                                     │
│   }                                                                                                    │
│ }                                                                                                      │
│                                                                                                        │
│ Remote Receiver Response: HTTP 504 Gateway Timeout (Duration: 5002ms)                                 │
│ Response Body: "upstream request timeout to payment-ledger-internal"                                   │
│                                                                                                        │
│ [ TRIGGER MANUAL REPLAY ]                                                                              │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘

```

##### Developer Integration Flow:

1. **API Key Generation:** Developer navigates to `Developer Settings` $\rightarrow$ clicks `[Create New API Key]`. Selects scopes (`interactions:read`, `callbacks:create`), picks environment (`Live` vs `Test`), and copies the plaintext key (`kora_live_...`). The key is hashed using SHA-256 and never displayed again.
2. **Webhook Registration:** Developer enters their HTTPS endpoint and selects event topics. The system generates a 256-bit HMAC signing secret.
3. **Payload Signature Verification:** Developer implements signature verification using the canonical formula:

$$\text{canonical} = t + "." + \text{raw\_body}$$


$$\text{signature} = \text{HMAC-SHA256}(\text{secret}, \text{canonical})$$



Rejects payloads with $\vert{}t_{\text{current}} - t\vert{} > 300\text{ seconds}$ to prevent replay attacks.
4. **Dead-Letter Recovery:** When the developer's server recovers from an outage, they visit the DLQ view, inspect the failed deliveries, and click `[Replay Now]` to re-queue the events through Celery.

---

### 4. Global UI/UX Interaction Design & Micro-Patterns

#### A. Persistent Softphone Dock (Frontline Workspace)

* **Dock Position:** Stays anchored to the bottom right of the browser across all page navigation paths.
* **Audio Telemetry Badge:** Continuously samples WebRTC connection quality:
* Green: RTT $<100\text{ ms}$, loss $<1\%$.
* Yellow: RTT $100\text{--}250\text{ ms}$, loss $1\text{--}5\%$.
* Red: RTT $>250\text{ ms}$, loss $>5\%$. Triggers prompt: *"Network unstable. Click here to forward call to your GSM mobile phone (+23480...)."*


* **Barge-in / Audio Device Safety:** Audio input devices are locked on call answer to prevent browser device crashes if a USB headset is bumped.

#### B. The Five-Minute Auto-Logout Guard (Financial Compliance)

* If an agent with high-risk financial permissions leaves their browser idle with no mouse or keyboard events for 5 minutes, presence automatically transitions to `AWAY`.
* After 10 minutes, the softphone unregisters to prevent unauthorized use of unattended call center workstations.

#### C. Live Intervention Banner

* When a supervisor engages in `Whisper` or `Barge-In`, an unobtrusive banner appears on the agent's screen:
* Whisper Mode: *"Supervisor Amaka is whispering to you (Customer cannot hear)."*
* Barge Mode: *"Supervisor Amaka has joined the call as a conference participant."*



---

### 5. Frontend Information Architecture & Route Map

```
/ (Root)
│
├── /auth
│   ├── /login
│   ├── /mfa-verify
│   ├── /register
│   └── /accept-invite
│
├── /workspace (Frontline Agent Shell)
│   ├── /omnichannel (Softphone, Screen-Pop, WhatsApp Tabs)
│   ├── /history (Agent's Past Completed Calls)
│   └── /performance (Personal QA Scores, ACW Averages)
│
├── /supervisor (Supervisor & QA Studio)
│   ├── /queues (Real-Time Queue Health Matrix)
│   ├── /agents (Agent Presence & Remote State Roster)
│   ├── /qa-studio (Media Player, Diarized Transcript, Scorecards)
│   └── /approvals (Multi-Party Financial & Action Review)
│
├── /designer (CX & Campaign Studio)
│   ├── /voicebots (Voice Agent Personas, Accents, Tools)
│   ├── /workflows (Visual DAG Builder & Simulation Canvas)
│   └── /campaigns (Progressive Outbound Lists & NCC DND Scrubber)
│
├── /developer (API & Webhook Platform)
│   ├── /api-keys (Token Generation & Scope Revocation)
│   ├── /webhooks (Subscriptions, Event Deliveries, DLQ Replay)
│   └── /traces (Distributed OpenTelemetry Trace Explorer)
│
└── /admin (System & Tenant Administration)
    ├── /billing (Lago Subscription, Invoices, Paystack Wallet)
    ├── /telephony (BYOC Trunks, SIP Extensions, Phone Numbers)
    ├── /team (Users, Memberships, Skill Matrices)
    └── /compliance (NDPA Retention, Operating Hours, Audit Logs)

```
