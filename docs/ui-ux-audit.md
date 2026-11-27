# Kora CX console — UI/UX audit (screen by screen)

**Date:** 2026-11-25 · **Scope:** `huzzy-cx` (Next.js 16 app) · **Method:** ran the app locally and captured every route at 1440×900 and 390×844 with Playwright, then cross-checked against the code.

## How to read this

- **Screens covered:** 20 public/auth routes and 33 console routes, desktop and mobile.
- **Two passes.** Pass 1 (sections 1–6) ran against a *stubbed* API with empty lists. Pass 2 (section 0, **read this first**) re-ran the app against the **live local API**: I registered a disposable owner (`ux.audit.*@example.com`), verified email, signed in, and used the console for real. Where pass 2 contradicts pass 1, pass 2 wins; retractions are listed in section 0.4.
- **Round 2 (section 0B)** covers populated data, workflow canvas, telephony and mocked live-call UI. **Still untested:** real call audio, provider credentials (Twilio/WhatsApp), supervisor/agent personas (blocked by seat limits), and MFA enrolment (skipped via "Remind me").
- **Test hook used.** Email codes are not logged by the API in dev, so for my own disposable account I inserted a known OTP using the same method as the repo's Cypress helper (`cypress.config.ts` → `issueKnownOtp`).
- **Caveat 3 – dev overlay.** The orange "1 Insight" pill and the Next.js error overlay are dev-mode only and ignored.
- Severity: **P0** blocks/breaks, **P1** hurts core usability or trust, **P2** polish/consistency.

Screenshots were captured to a temp folder and are not committed; re-run the capture (see end) to regenerate.

---

## Fix status (2026-11-25)

Sections from "0. Live walkthrough findings" onward are the original audit and describe the app **before** these fixes. Where the tables below disagree with each other, the later round wins.

Verified in a real browser against the live local API (no page errors; `tsc` clean for `src/`).

### Fixed

| Finding | What changed |
|---|---|
| X1 / X2 no error pages, stock 404 | Added `app/error.tsx`, `app/app/error.tsx` (shell stays up, Try again + reference), `global-error.tsx`, branded `not-found.tsx`, `app/app/loading.tsx`. Uses this Next version's `retry` prop (not `reset`). |
| L5 "Request failed." on register | `api.ts` now parses FastAPI array `detail` into a readable message. |
| L1 invite blocked silently | Error now shows **inside** the dialog with an "Upgrade plan" prompt; inline email validation; required markers; button disabled while sending. |
| L2 API keys / Webhooks | New `PlanGate` component replaces the raw red error. Superseded in round 3: both features are now on every plan. Defensive normalisation in `lib/developer.ts`. |
| L3 Desk dead end for owners | Presence stops polling after 403/404; clear inline explanation + "Invite an agent" link replaces the tiny red text; accessible name now includes current status (L10). |
| L4 prototype setup wizard | `/app/setup` redirects to the real Overview checklist. |
| L6 raw enums | New `humanize`/`formatDuration`/`formatMoney`/`timeAgo` helpers; `StatusBadge` is coloured and readable everywhere; Billing shows "Free plan". |
| L8 invite validation, L14 strikethrough | Done (see L1). Completed checklist items are no longer struck through. |
| L11 palette | Now "Search pages and settings…", shows the section instead of a URL, keeps every Settings page searchable. |
| L13 / X14 sidebar + settings double nav | One settings nav. The first attempt kept the in-page tab bar; round 3 reversed it, so the sidebar Settings group is the only nav. Mobile pages checked: no horizontal overflow on Activity/Approvals/Reports. |
| X3 naming drift | Breadcrumbs and nav now agree: Escalation / Oversight / Build & manage / Platform; "QA Studio" -> "Quality reviews"; desk heading "Escalation desk"; distinct icon for Agents. |
| P1 fake customer detail | Rebuilt on real data: name, reference, interaction count, last contact, average duration, conversation history. |
| P2–P4 customers / activity / history / interaction detail | One shared `InteractionsTable` (newest first, customer, channel, status, duration, outcome); customers list shows interaction count + last contact; interaction detail leads with the customer, plain-language labels, helpful empty states, "Turn this into a test". |
| P5–P6 approvals | Tabs (Needs decision / Decided), ₦ amounts, customer + age; detail shows customer, identity-verified badge, what happened, and **disables Approve/Reject with an explanation** when your role isn't eligible. Internal jargon removed. |
| P7–P8 QA | Renamed "Quality reviews"; summary tiles, worst-first sort, score bands; detail shows the **per-dimension breakdown**; honest "Not scored yet" for the placeholder rubric. *Backend:* `/interactions/quality` now returns `score_breakdown`, channel, customer name. |
| P9 reports | Date range, include-simulations toggle, resolved / escalated rates, mm:ss duration, conversations-per-day chart, breakdown by channel and outcome. |
| T1 prompt/confirm | New `RoutingDialog`: **assign a published voice agent (or workflow) to a number** with a proper dialog; used for numbers, messaging channels and campaigns. Billing cancel uses a real confirmation dialog. No `window.prompt/confirm` remain. Numbers table shows the agent's name and warns when none is assigned. |
| T3 chat test | Bubbles, thinking indicator, Enter to send, and an explicit banner when the reply is a canned stub. *Backend:* `reply_source` field added; the stub no longer matches "hi" inside other words. |
| Toast hiding buttons | Toasts now appear top-centre, not over bottom-right actions. |
| Workflow canvas | Full-height canvas; steps auto-place **after the selected step and auto-connect**; auto-fit; **Tidy up**; starter templates on the empty canvas; problems shown **on the step** (red/amber ring + "!") with a banner that jumps to it; plain-language messages; larger connection handles; Delete key; naming dialog on create; "Not live yet" replaces "Incomplete"; minimap only for larger graphs. 0 overlapping nodes in the verification run (was 3 of 4 overlapping). |
| Overview | Added "Choose who answers your number" step and a seat note on "Invite the team". |
| Hero | Product-plane mask widened so the mock UI is legible. |

### Corrections to this audit

- **L7 was wrong.** "MFA reminder repeats every login" was a mistake in my test script, not the product. The server honours the snooze (audit log shows one snooze). No change made.

### Round 3 (2026-11-25): decisions you made, applied

| Topic | What changed |
|---|---|
| **Free plan has API keys + webhooks** | `plan_catalog.py`: `developer_api` and `webhooks` are now on every plan (Free, Starter, Business, Enterprise); feature lists and backend tests updated. Business/Enterprise still differ by seats and `all_channels`. The UI plan-gate copy is now generic (it would only appear if a plan ever excluded them). `pytest` couldn't run at the time; it was fixed in round 4. |
| **One desk, built to the spec (S16 / spatial-architecture §8)** | `/app/workspace/omnichannel` is now the single Escalation canvas: a **non-blocking offer list** (Shift+A/Shift+D; Escape never declines; poll failures show an error, not "No offers"), **Zone 1** identity + verification + handoff reason, **Zone 2** timeline (system events + the AI's decision trace), **Zone 3** pinned **comms dock** on real LiveKit state and telemetry (Connecting/Live/Reconnecting/Ended, mute, transfer, end, audio quality, mic-blocked handling), **Zone 4** tools + **wrap-up that survives disconnect**, calls the live wrap-up API, and only then sets presence to Available. Transfer uses the real transfer API. A reload mid-call restores the conversation. |
| **Loose ends removed** | Deleted the scripted preview stack that mounted beside live data: `incoming-offer`, `softphone-dock`, `wrap-up-drawer`, `transfer-dialog` (old), `desk-room`, the old `intervention-banner`, stores `interaction`/`softphone`/`presence`/`persona`, `workspace-data`, `section-configs`, `generic-section`, `record-detail`, `record-controls`, `property-row`, `designer-data`, `supervisor-data` (all unused or preview-only). Legacy `/app/<section>` redirects were kept. |
| **Intervention** | Only **Monitor (listen-only)** has backend support (`/workspace/interactions/{id}/listen`). It's now a real in-flow strip under the header (neutral blue, not coral/violet) started from **Listen live** on an in-progress interaction (supervisors only, as the API requires). **Whisper / Barge / Takeover were removed from the UI**: no endpoints exist to enforce who hears whom. |
| **QA grading: confirmed wired, grader is a stub** | See "QA grading wiring" below. |
| **Settings navigation corrected** | I had collapsed the sidebar's Settings group and kept the in-page tab bar. The spec says the opposite (§5: *one nav, the sidebar Settings group, no duplicate in-page nav*). Fixed: sidebar group restored, tab bar removed, sidebar links now expose `aria-current`. |
| **Workflow editor** | Added: **undo/redo** (Ctrl/⌘Z, Shift+Z, Y), **drag from the library** onto the canvas, **copy / paste / duplicate** (Ctrl/⌘ C, V, D), a **branch-condition builder** (field · comparison · value, with "Edit as text"), **smart default edge labels** (true/false, next unused agent exit, approval reject), **collapsible Steps and Settings panels**, **library search** (`/` to focus), a **publish dialog** that states the new version, applies-to and warnings (Cancel is the default focus), an **unsaved-changes indicator** and leave-page warning, a **published-version note** ("v1 is live; edits save to a draft"), a **walk-through overlay** painting active/done steps (and run status for real runs) on the same canvas, a visible **Run history** link, and **editing is blocked until the saved draft has loaded** (fixes a race where an early step was overwritten). |

### QA grading wiring (verified)

1. Interaction ends → outbox event `interaction.completed` → `_on_interaction_completed`.
2. If `TEMPORAL_POSTCALL` is `dual` or `temporal`, the outbox starts `PostCallEnrichmentWorkflow` (redact → core wrap-up → summary → **deep + `grade_qa` in parallel** → finalize). `grade_qa` calls `/internal/postcall/qa`, which writes a `QualityEvaluation`; `GET /interactions/quality` returns it and Quality reviews renders it.
3. **In this environment `TEMPORAL_POSTCALL=off`**, so the workflow is never started (`start_postcall_workflow` returns `skipped`) and **no QA row is created from real calls**. Only the Celery summary runs.
4. Even when enabled, **the grader is a stub**: I ran the real `grade_qa` service on a seeded interaction and it wrote `rubric_key="stub"`, `total_score=0`, `score_breakdown={"stub": 0}`, `status="draft"`. The UI now shows that as "Not scored yet" instead of a misleading zero.

So the plumbing (event → workflow → activity → database → API → UI) is correctly wired. What's missing is the grading itself (rubric + model) and turning the flag on.

### Cypress (updated with the cypress-author rules)

New and updated specs follow the author skill: stable `data-cy` selectors, no arbitrary waits, `cy.intercept` aliases, existing helpers reused, header comments with the date. New helpers: `cy.selectByLabel` (Radix selects don't respond to `cy.click` on options, so it chooses with the keyboard), `cy.setPlan` (Free-plan tests; `apiRegister` silently puts every test org on Business), `cy.seedQualityReview`, and richer `seedCustomerInteraction` / `seedDeskOffer` (real LiveKit room + AI decision trace, selectable status). Chrome now launches with a fake microphone so the desk genuinely joins a LiveKit room in headed runs. Also fixed: `seedDeskOffer` collided on the customer phone identifier when two tests shared an org.

New / rewritten: `workspace/omnichannel`, `designer/workflows`, `designer/workflow-editor`, `overview/setup-redirect` (replaces the wizard spec), `customers/detail` (replaces `detail-preview`), `customers/list`, `insights/activity`, `insights/interaction-detail` (incl. listen-live permissions), `insights/reports`, `workspace/history`, `supervisor/approvals` (supervisor flow + owner-disabled), `supervisor/qa-studio` (scored + placeholder), `developer/api-keys` and `developer/webhooks` (Free and Starter plans), `settings/telephony` (assign agent, no native prompt), `settings/team` (inline validation, Free-plan seat refusal), `shell/settings-nav`, `shell/not-found`, `shell/command-palette`.

### Backend fixes found by testing (round 4)

| Problem | Fix |
|---|---|
| **Approval decision returned HTTP 500 with a raw traceback** when the Temporal approval workflow didn't exist, even though the decision was already saved. | `apps/actions/services/decisions.py`: a missing workflow (`NOT_FOUND`) is tolerated: a rejection stays rejected (200); an approval that completed quorum runs through the existing in-process path (same as `TEMPORAL_HRA=celery`). An unreachable Temporal server now returns **503** with "Your decision was saved, but the approval workflow could not be notified…" (temporalio raises a plain `RuntimeError` on connect failure, which is now handled). |
| **Tenant-isolation check never ran** in `interactions/services/temporal_bridge._resolve`: four `if not X.objects.filter(...).aexists():` checks were missing `await`, so the coroutine was always truthy and the organisation check was dead for post-call, digital, approval and workflow-run ids. | Added `await` to all four. Verified in the live container: another organisation now gets `NotFoundError`; the owning organisation still resolves. **Worth a security review of anything that relied on this check.** |
| `GET /interactions` had no customer filter, so customer pages filtered the latest 100 rows in the browser. | Added `customer_id` to the API (repository, service, view); the Customers pages now use it. |
| `pytest` could not even import: `testkit/async_factory.py` subclassed `DjangoModelFactory.Meta`, which factory-boy 3.3 no longer exposes. | `class Meta: abstract = True`. The suite now imports and starts. |

**Test database (resolved):** the testcontainers DB is fresh each run, and it failed because `integrations/migrations/0003_s04_seed_demo_source.py` queried the live `Organisation` model through the soft-delete manager (`archived_at IS NULL`) before `organisations.0004` creates that column. It only worked on incrementally-migrated databases. It now uses `super_objects`. `pytest apps` runs: **594 passed, 18 failed**; the failures are environmental or older (real Paystack 401 and MailerSend 429 because test settings don't blank those credentials, a non-UUID event id in `test_s07`, the free plan lacking `all_channels` in `test_s08_messaging`) and `test_voice_worker_refactor.py` needs `livekit.agents`, which isn't installed in this venv.

**Temporal bridge (resolved, with tests):** the dead tenant check could let any authenticated member of one organisation send `approval.granted`/`approval.rejected` to **another organisation's** approval workflow, if they knew the request id. Fixed (see above). Added `test_temporal_bridge_tenancy.py` (fails on the old code, passes on the fix) and `test_async_orm_awaited.py`, a repo-wide guard that fails CI on any un-awaited async ORM call. **Approval signals over HTTP (resolved):** the bridge route only checks authentication, so a member could post `approval.granted`/`approval.rejected` for their own organisation's workflow and skip the role, separation-of-duties and quorum rules. The HTTP route now refuses every `approval.*` signal with 403 and points to `/actions/{id}/approve|reject`. The legitimate path is unaffected (it signals the workflow in-process) and non-approval signals such as `message.received` still work. No frontend or worker called the route with approval signals; Research docs, the API changelog and the READMEs were updated to match on 2026-11-26.

**Still open:** QA grading is a stub and `TEMPORAL_POSTCALL=off` here.

### Cypress run status (final, headed)

All specs I wrote or changed pass: desk (5), workflows (1), workflow editor (9), setup redirect, customers detail (2) and list, activity, interaction detail (2), reports, history, approvals (3, including a real end-to-end reject), quality reviews (2), API keys (Free and Starter), webhooks, telephony (2), team (3), settings nav (2), not-found (2), command palette (2), plus voice-agent detail (2) and campaigns (2), whose specs needed a `mode` and an outbound channel. Adjacent specs also pass: RBAC persona gate (5), nav/theme/notifications (3), onboarding, messaging, queues, agents.

`settings/billing` now passes (4): payments-disabled state, preset top-up (amount + idempotency key), and custom-amount range validation. It was failing before because the form only renders when payments are enabled, which the old spec never arranged.

### Not fixed (needs a decision or backend work)

- **Free-plan seats (L1 root cause):** Free keeps 1 seat, so an owner still can't invite a supervisor to try approvals. The invite dialog now explains this with an upgrade path. (API keys and webhooks are no longer limited.)
- **Approvals/QA only populate through real calls.** No sample-data button was built; QA grading in the backend is still a placeholder (`rubric_key="stub"`).
- ~~Two competing desk UIs~~ — resolved in round 3 (see above).
- **Seeded mock bank (L9)** on new workspaces and the localhost SIP URI hint are environment/seed issues.
- ~~Interaction list has no customer filter~~ — resolved in round 4.
- **Overview traffic metrics are hard-coded** (`0` and dashes in `app/app/page.tsx`), so they stay empty even after traffic arrives.
- **Desk transfer has no handover note**; it only moves the interaction to another queue.
- **Unrecognised roles fall back to the Agent persona** (`lib/roles.ts`) instead of failing closed.
- **Workflow editor, still open:** multi-select and marquee copy, a minimap toggle, edge-label editing directly on the line, "create new draft from published" as an explicit action (today edits always save to the draft), and a diff before publishing.
- **Cypress:** specs not listed above (auth, marketing, RBAC, billing, security, etc.) were not changed and were not re-run in this pass.

## 0. Live walkthrough findings (real API) — read first

Flow walked: `/register` → verify email (wrong code, then right code) → `/setup-mfa` (skipped) → console → setup wizard → voice agent create/edit/simulate → team invite → billing → developer → compliance → desk presence → command palette → notifications → dark mode → 390px.

### 0.1 Blockers: a brand-new owner hits dead ends (P0)

| # | What happens | Evidence | Fix |
|---|---|---|---|
| L1 | **Owner cannot invite anyone.** Team → Invite member → "Create invitation" returns **409 "This plan has no available seats. Upgrade the plan…"**. The message renders on the page *behind the modal*; the dialog stays open and silent; no link to Billing. The Overview checklist item "Invite the team" is therefore unachievable on the free plan. | `flow/42-invite-sent.png` | Show the error inside the dialog with an "Upgrade plan" action; disable "Invite member" (with tooltip) when seats = 0; say up front that Free = 1 seat. |
| L2 | **API keys and Webhooks are in the nav for everyone, then fail.** Pages show red "This feature is not included in the current plan." **and** "No API keys yet. Create one to call the public API." with an enabled **Create key** button. Webhooks shows the same red text plus an empty event catalog. Network: 403s. No upgrade path. | `real/app_developer_api-keys.png`, `…webhooks.png` | Plan-gated empty state with lock icon, what the feature does, and "Upgrade to Business". Disable primary actions. Billing page already says API/webhooks are Business+; link there. |
| L3 | **Owner can't use the Desk.** Presence → Available fails with tiny red text "No agent profile for this user." under the dropdown. No explanation or action (how to create an agent profile). Background `POST …/agents/presence/heartbeat` returns 403 and `POST …/workspace/presence` returns 404 repeatedly on every page, silently. | `flow/31-presence-after.png`, console | Hide/disable presence for roles without an agent profile, or offer "Create my agent profile"; stop polling after 403/404. |
| L4 | **Setup wizard (`/app/setup`) is a prototype, not the real setup.** Footer says "Prototype wizard · nothing is provisioned, charged or sent." It prefills a UK number (+44 20 7946 0101) for a Nigerian product, lists fictional invitees (Amaka Nwosu – Supervisor, Ibrahim Adeyinka – Agent) as if already added, offers a simulated ₦25,000 top-up, and "Finish setup" drops you on `/app/supervisor/queues`. Meanwhile the real Overview checklist lives elsewhere. | `flow/12-setup-wizard.png`, `13-wizard-step3/4.png` | Remove it from the user path or wire it to the real APIs; never show seeded people/numbers as the user's own data. |

### 0.2 Other live findings

| # | Gap | Evidence | Fix |
|---|---|---|---|
| L5 | **Registration swallows the server's validation message.** `check-email` returns 422 with a clear reason (e.g. reserved `.invalid` domain) but the UI shows only "Request failed." The client's `errorMessage()` handles string `detail`, not FastAPI's array form. Error text is also jammed under the password chips. | `flow/04-register-step2.png`, `src/lib/api.ts` | Parse `detail[].msg`, show it under the email field. |
| L6 | **Raw backend enums leak into UI:** Billing badge `not_subscribed` (later `active` once async provisioning finished — state flipped while I watched); Queues strategy `round_robin`; table "Active" column holding an "Active" pill. | `real/app_settings_billing.png`, `13-wizard-step5.png` | Map to labels; show "Setting up your plan…" during provisioning. |
| L7 | ~~**MFA nag repeats on every login.**~~ **Retracted — test-script error, not a product bug.** I chose "Remind me in 7 days" and still landed on `/setup-mfa` at each subsequent sign-in (3 logins). Audit log even records "MFA Setup Prompt Snoozed" each time. | `flow/11-after-login.png` | Honour the snooze; show it as a dismissible banner instead of a full-page interstitial. |
| L8 | **Invite form validation is silent.** Typing `not-an-email` just greys the button; no inline message. Name field comes before email and is required, which isn't indicated. | `flow/41-invite-bad-email.png` | Inline errors on blur; required markers. |
| L9 | **Fresh workspace is pre-wired to a mock bank.** Integrations already lists "Core banking" (openapi, *connected*) pointing at `http://mockoon:3001` with tools enabled/proposed. A real customer would see a dev fixture as their own integration. | `real/app_settings_integrations.png` | Seed only in dev; label demo data. |
| L10 | **Presence button's accessible name is "Presence"**, so screen readers never hear the current state ("Offline"). | DOM: `aria-label="Presence"` | Use `aria-label="Presence: Offline"` or `aria-describedby`. |
| L11 | **Command palette is pages-only** ("Search pages…") and shows raw route paths (`/app/designer/voice-agents`) as secondary text; the header trigger just says "Search". No customers, interactions, agents or actions ("Create queue"). | `flow/32-cmdk.png` | Add entities and actions; show breadcrumb-style context instead of URLs; rename trigger. |
| L12 | **Voice-agent editor:** *Save draft* / *Save and publish* sit at the very bottom of a very long form (section nav is sticky, actions aren't). Mixed control styles (native `<select>` for Ambient sound vs styled selects elsewhere). Simulation is a separate tab, unclear whether it tests unsaved edits. Header shows "draft · No version saved yet" but no unsaved-changes indicator. | `flow/23-va-bottom.png`, `25-va-simulation.png` | Sticky action bar with dirty state; consistent select component; "Testing draft (unsaved)" label. |
| L13 | **Mobile (390px) horizontal overflow** on Team (table) and Voice-agent editor. Settings tab bar wraps into four rows and pushes content below the fold on Billing. | `flow/51-m-*.png`, overflow probe | Responsive table → cards; collapse settings nav to a select/drawer on small screens. |
| L14 | **Overview setup checklist** correctly auto-completed "Add a contact centre" (good), but completed items are struck through like deleted tasks. | `flow/11b-after-mfa-skip.png` | Use a check + muted text, no strikethrough. |

### 0.3 Things that work well (keep)

- Register → verify flow is clear: step 1/2 split, live password-strength chips, wrong-code error "That code is invalid or has expired." is specific; success screen explains what the email is used for.
- `/setup-mfa` is a model screen: four methods, "Recommended" tag, snooze with durations.
- Campaign form explains *why* it's blocked with inline fix links ("Connect telephony", "Open voice agents").
- Billing shows clear plan cards with seat pricing and a monthly/yearly toggle; dark mode is consistent across shell, cards and billing.
- Compliance page gives an honest "Not available yet" per control and a real security audit log with export.
- Voice-agent editor: sticky section rail, helpful prompt guidance, draft-only suggestions, explicit credit gating on Cloud sims.
- Notifications popover and command palette open fast and are keyboard-friendly (`⌘K`).

### 0.4 Corrections to pass 1 (stub artifacts — not real bugs)

- Team page "header with no empty row": real data shows the owner row (the empty table only appeared with the stub).
- Billing `undefined / undefined` seats and "nothing selectable": real page shows plan cards and `1 / 1` seats. (Defensive formatting is still advisable, but this isn't a live bug.)
- Developer pages **crashing**: with the real API they render a plan-gating error (L2). The missing `error.tsx` (X1) is still real, because nothing prevents the next unexpected response shape from white-screening.
- Pricing page "three cards of nothing" was caused by the stub's empty `/plans`; the real Billing page loads plans fine. Verify `/pricing` against the live catalog separately.

### 0.5 Revised priority order

1. **L1, L2, L3** – free-plan owner dead ends (invite, developer, desk). These make the product feel broken on day one.
2. **L4** – remove or wire the prototype setup wizard; **L9** stop shipping mock data into fresh workspaces.
3. **L5, L7, L8** – make auth/forms honest and recoverable (surface server errors, honour snooze, inline validation).
4. X1/X2 error boundaries + 404, then X3/X4 naming/header consistency.

---

## 0B. Round 2 — can data actually get populated? (Customers, Approvals, QA, calls, workflows)

**Method.** Continued with the same disposable owner. Published the voice agent, ran a chat test, created a SIP trunk, attempted every UI path that could produce customers/approvals/QA, then — where the product gave no path — **seeded realistic records directly into this test tenant only** (5 customers, 6 interactions, 4 refund requests, 4 QA scores) and mocked the desk/call state so the populated screens could be reviewed. A temporary harness page used for the call mock was deleted afterwards; no app code was changed.

### 0B.1 What each of these is *for* (plain language) and how it fills

| Area | What it's meant to do | How it gets data (backend reality) | Can an owner trigger it from the UI today? |
|---|---|---|---|
| **Customers** | The people who contact you, matched by phone/ID, so an agent sees who they're talking to and their history. | Created when an interaction arrives with a known/new caller (`customer_ref`), or by `POST /customers`. | **No.** The page has no "Add/Import customer" and says "appear as interactions … create records". Chat Simulation created none. |
| **Interactions (Activity/History)** | One row per call/chat: status, disposition, summary, recordings, transcripts, tool calls. | Created by voice/messaging workers via a service token when a real call/chat starts. | **Only via a real call or Simulation voice call** (needs LiveKit + provider keys + a number bound to an agent; see 0B.3). |
| **Approvals** | A safety gate: when an AI agent wants to do a risky thing (e.g. refund ₦45,000) it creates a request; a supervisor (and finance above ₦10,000) approves or rejects before the bank API is called. | Needs (1) an integration tool mapped to an action code like `refund` (creates a high-risk definition), (2) an AI agent calling it during a live interaction. Zero definitions/requests exist in the whole local DB. | **No.** Owner sees Approve/Reject but the API answers 403 *"This role is not required for the action."*; a supervisor is required and L1 blocks inviting one. |
| **QA Studio** | Automatic scoring of each finished interaction against a rubric (greeting, ID&V, accuracy, compliance, empathy) so supervisors can review weak calls and coach. | Written by the post-call pipeline after an interaction completes. **The pipeline's QA step is currently a stub** (`rubric_key="stub"`, `total_score=0`, `{"stub": 0}`), so even real calls would show 0. | **No.** |
| **Queues / Agents** | Where escalated work waits and who can take it. | Queue seeded ("General"). Agents require invited members + workforce profiles (seats!). | Partially (queue yes; agents blocked by seats). |

**Net:** on a fresh free workspace an owner cannot produce a single customer, approval or QA record through the product. That is why these screens feel purposeless — there is no guided path and no demo data. This is the single biggest onboarding gap.

### 0B.2 Populated-screen findings (after seeding)

| # | Screen | Finding | Evidence | Suggested fix |
|---|---|---|---|---|
| P1 | **Customer detail** | **Shows hard-coded fake data.** Clicking a seeded customer opens "Jordan Lee · Customer since March 2021 · Reference ••••2841" with invented interactions ("Payment date support… Alex Morgan"). Tiny "Preview/illustrative" labels do not stop it being the wrong person. P0 trust issue: the name on the row ≠ the name on the page. | `pop/customer-detail.png` | Render the real record; if a section isn't built, hide it rather than faking it. |
| P2 | Customers list | Only Name + Reference. No phone, last contact, # interactions, verified badge, channel; no "Add customer" or import; rows are unsorted. | `pop/customers.png` | Add columns + create/import + link to interactions. |
| P3 | Activity / History | Two near-identical tables. Not sorted by time (11/23 → 11/25 → 11/24 …). Raw enums (`in_progress`, `completed`), channel shown as an underlined link, "Source: Live" on everything, **no customer, duration, agent, queue, or disposition (Activity)**. | `pop/activity.png`, `history.png` | Merge into one Interactions list; newest first; customer + duration + outcome + AI/human handled-by; filters (date, channel, status, queue). |
| P4 | Interaction detail | Title is "whatsapp interaction" (no customer); "AI: not_applicable" and "ENRICHMENT not_applicable" raw values; "Back to history" even when arriving from Activity; "Save as scenario" jargon unexplained; Recordings/Transcripts/Tools are three bare empty lines. Summary text *is* shown (good). | `pop/interaction-detail.png` | Customer header + timeline (events), transcript with speaker turns, plain-language labels. |
| P5 | Approvals list | Rows show only `refund`, `5000.00 NGN`, `pending_approval`. No customer, reason, requester, age/SLA, or which role is needed; pending and decided items are mixed with no tabs; amounts unformatted (₦5,000). | `pop/approvals.png` | Tabs (Pending / Decided), ₦ formatting, customer + reason + "waiting 3h · SLA 24h", needs-your-action badge. |
| P6 | Approval detail | Raw interaction UUID link; subtitle mentions "the Temporal saga" (internal jargon); no customer, no verified-ID state, no transcript snippet, no reason; **Approve/Reject shown to a user who isn't eligible** and only fails after confirming. Confirm dialog itself is good (explains irreversibility and separation of duties). | `pop/approval-detail.png`, API 403 | Show eligibility up front ("Needs supervisor — you're an owner"); add context panel; optional comment field; link to the call. |
| P7 | QA Studio list | Rows are just `service-v1 · 86 · final`. No agent/customer/date/channel, no pass-fail threshold, no filters/sort, no flag for low scores. | `pop/qa.png` | Columns: date, interaction, agent (AI/human), score with colour band, rubric flags; sort lowest first. |
| P8 | QA detail | Raw interaction UUID as subtitle; the stored `score_breakdown` (five dimensions) **is not displayed at all**; no reviewer actions (override score, comment, mark coached); transcript pane empty. | `pop/qa-detail.png` | Radar/bars per dimension, evidence snippets linked to transcript timestamps, reviewer notes, "Coach" action. |
| P9 | Reports | After seeding: 6 / 6 / 0 / `291s`. Still four tiles, no charts, no date range, avg duration as raw seconds, hint text "Run Simulation test calls…" persists when data exists. | `pop/reports.png` | Time series, by channel/queue/outcome, AHT as mm:ss, containment (AI-resolved) rate, date range. |
| P10 | Performance | Empty for an owner even though QA scores exist; explains why (good) but gives owners no alternative (team performance). | `pop/performance.png` | Role-aware: owners/supervisors see team view. |
| P11 | Queue detail | Read-only config. No live waiting/agents/SLA and no way to edit. | `pop/queue-detail.png` | Live floor widgets + edit. |

### 0B.3 Live calls, telephony and messaging (real + mocked)

**Real:** the generic SIP trunk flow worked end-to-end (LiveKit trunk and dispatch rule were created, number listed). Chat simulation ran.

| # | Finding | Evidence | Fix |
|---|---|---|---|
| T1 | **No UI binds a published agent to a phone number.** The Inbound-numbers table shows "Agent version —" with a single **Orchestration** button. That button calls `window.prompt("Published workflow definition id…")`, i.e. you must paste a UUID into a browser prompt. The default ("simple") path of number → agent has no control at all. Same prompt pattern on Messaging and Campaign pages (4 native `prompt`/`confirm` calls total). | `tel/02-after-trunk.png`, `telephony/page.tsx:192`, grep | Row action "Assign agent" (select of published agents) + "Use workflow" (select), in a proper dialog. |
| T2 | After creating a trunk there is no "next steps" (what to configure at your carrier, SIP URI, test call). The SIP URI is shown at the very top of the page as `sip:127.0.0.1:5060` (a localhost value). | page text | Post-create success panel with copyable URI + checklist + "Place a test call". |
| T3 | **Chat test replies with the greeting, not an answer.** I asked about a payment date and a ₦5,000 refund; the "assistant" replied *"Hello, thanks for calling. How can I help you today?"*. No error, no typing indicator, plain `user:`/`assistant:` text in a box, and the Debug log still says "Events appear here when you start a call" (it doesn't log chat). Either the first turn is intentionally the greeting (then the user's message is silently ignored) or the model isn't answering; both look broken. | `flow/64-sim-chat-reply.png` | Show greeting before the user types; real chat bubbles; thinking indicator; log events; surface model errors. |
| T4 | **Dead UI:** the incoming-offer modal, softphone dock, after-call drawer and intervention banner are mounted in the shell but **nothing in the app ever triggers them** (`ringOffer`/`startCall` are only defined, never called). Meanwhile the actual Desk page uses a different, simpler REST/polling UI. Two competing designs for the same job. | grep, `stores/interaction.ts` | Pick one; delete or wire the other. |

**Mocked live-call states (real components, mocked data):**

- **Incoming offer** is a *blocking centred modal* with a countdown and "Accept & answer". It shows queue, customer, "Waited 01:42" and delivery, but no **handoff reason, AI summary, ID&V state or tools already run** — exactly what the product's own journey doc says an agent needs before answering. Focus lands on the close "X", not Accept. It also hides whatever the agent was doing.
- **In-call dock** is a bottom bar (Mute/Hold/Transfer/Keypad/End, quality, latency) with a cramped live transcript squeezed below it that clips at the window edge; it **covers the bottom of the sidebar** (Settings nav). There is no customer context panel next to the call; the screen-pop lives only on the Desk page.
- **After-call drawer** prefills a disposition and an "AI draft" summary (currently canned text about "28 Apr instalment"), but a lingering toast **covers the drawer's primary button** ("Save & go available"); the drawer is modal so the agent can't consult the record while wrapping up.
- **Desk page (populated):** offers show only a phone number (no name, queue, wait, reason, countdown); the "Call" card lists raw tool names (`getTransaction ✓`, `refund …pending`, `lookupLoan ✗`) with no explanation of what they mean. Good: clear green/amber/red status chips, Simulation badge.
- **Supervisor intervention banner** ("Amaka Nwosu is whispering to Ibrahim Adeyinka") is clear, but it overlays the top header (breadcrumb/search disappear) instead of pushing content down, and uses violet which the visual-token doc reserves for AI.

### 0B.4 Workflow canvas — usability review and how to improve it

Flow tried: New workflow → add Trigger, Agent session, Branch condition, End → connect → select → Validate.

**What happens today**

1. "New workflow" instantly creates a draft called "New workflow" (no name step; every click makes another draft).
2. Node library is *click-to-add only* (no drag-and-drop). Each click drops a 252×142px node on a **diagonal staircase**, so nodes overlap each other and run off the canvas.
3. The canvas is a fixed **658×420px** box in a tall page (≈half the viewport below it is blank). Even after "fit view" nodes overlap and the minimap covers real nodes.
4. Connection handles are 15px dots on the node edge, hidden when nodes overlap; one of my three drags silently created no edge. No auto-connect, no hint when a drag is invalid.
5. The right config panel shows the *last added* node, not an empty "select something" state; to edit another you must click it.
6. **Validation lives below the canvas** as a text list ("2 node(s) unreachable from the trigger", "No end node is reachable") — the offending nodes are not highlighted. The red banner above says "see the validation panel below" (below the fold).
7. A local "Preview / Step / Reset" exists but is far below; "Execution history" is a button at the very bottom.
8. Library shows "Incomplete" badges on *Ask a question* and *Verify identity* with no explanation of what's missing/disabled.
9. No undo/redo, auto-layout, copy/paste, multi-select, snap-to-grid, or keyboard shortcuts surfaced; no empty-canvas guidance (it's literally blank).
10. Config for "Agent session" requires choosing a published agent; if none exist the dropdown just says "Select…" with no link to create/publish one.

**Recommended redesign (in priority order)**

| Priority | Change | Why |
|---|---|---|
| P0 | **Make the editor full-height** (canvas fills viewport; library and config as collapsible side panels; validation as a bottom drawer/badge). | 420px for a graph editor is unusable; nodes can't be seen. |
| P0 | **Smaller, denser nodes** (≈180×64: icon, title, one-line subtitle, status dot) and **auto-place new nodes after the selected node** (or at viewport centre) with a left-to-right layout; add "Tidy up" (auto-layout) and auto-fit on add. | Eliminates overlap and off-screen nodes. |
| P0 | **Start from a template or a pre-placed Trigger → End skeleton** ("Inbound call → Agent → Resolve/Escalate", "Collections reminder", "Identity check → refund approval"). Empty canvas shows a prompt: "Start with a template or add a trigger". | Blank canvas is the biggest intimidation; the product's mental model (trigger → agent → decision → end) can be shown. |
| P0 | **Inline validation on nodes** (red ring + tooltip "Needs an agent version"), clickable list that focuses the node, and a persistent "3 issues" chip beside Publish. | Users fix what they see; today they must map text to nodes. |
| P1 | **Drag-and-drop from the library** plus click-to-add; **drag from a handle onto empty space to open a "what next?" menu** (like Zapier/n8n); larger 24px handles with hover glow; show valid targets while dragging. | Direct manipulation is the expected canvas idiom. |
| P1 | **Name the workflow on create** (dialog with name + trigger type) and make the title inline-editable. | Avoid a pile of "New workflow". |
| P1 | **Branch node UX:** two labelled outputs (✓ Yes / ✗ No) on the node, expression builder with variable picker and example, instead of a bare text expression. | "Expression is empty" is the most likely first error. |
| P1 | **Plain-language node picker with search** (`/` or Cmd+K on canvas) and short descriptions; group "Conversation / Logic / Actions"; explain "Incomplete" ("Coming soon" vs "Needs setup"). | Reduces jargon (D&V, durable timer). |
| P1 | **Run/preview in context**: a "Test" button that walks the graph on the canvas, highlighting the active node and showing variables; link "Execution history" from the header. | Currently preview is hidden under the fold. |
| P2 | Undo/redo, copy/paste, multi-select, snap-to-grid, keyboard shortcuts cheat-sheet (`?`), minimap collapsed by default and not overlapping content, zoom % control, mobile "view-only" mode. | Standard editor affordances; builds trust. |
| P2 | Versioning clarity: show "Draft · unsaved changes" dirty state, last-saved time, and a diff before Publish; on publish, state which numbers/campaigns use the workflow. | Safety for live traffic. |
| P2 | Agent session node: inline "Create agent" link when none published; show agent name + version on the node face. | Remove dead end in config. |

### 0B.5 Recommended fixes to *unblock the learning curve* (so owners understand these areas)

1. **"Load sample data" button** (clearly labelled demo, deletable) that creates a few customers, interactions, a pending refund approval and scored QA reviews. Every empty state then offers "See an example".
2. **A "How it works" strip on Customers, Approvals and QA Studio** (one sentence + 3-step diagram: *Call happens → AI acts / human wraps up → record appears here*).
3. **Make prerequisites visible in the Overview checklist:** show "Needs a plan with seats" next to *Invite the team*; add *Bind an agent to a number* and *Place a test call* as steps (these are what actually produce data).
4. **Fix the free-plan story** (L1/L2/L3): either allow 2–3 seats and test API keys on Free, or show clear upgrade prompts at each blocked action.
5. **Remove or label every hard-coded preview** (customer detail, ACW draft summary, quality 98.3%/48 ms, offer "Waited 01:42") — fake numbers in an operational console erode trust.

### 0B.6 Still not verified

Real voice call audio/transcripts (needs provider keys + a bound number), WhatsApp/Twilio provider connections (credentials required; forms validated but not submitted), a supervisor/agent persona (blocked by seats), real approval execution, and a populated workflow run history.

---

## 1. Summary

The visual language is strong and coherent: coral brand, Plus Jakarta Sans, calm surfaces, tidy marketing pages. The gaps are structural, not cosmetic:

1. **No resilience layer** – there is no `error.tsx`, `not-found.tsx` or `loading.tsx` anywhere in `src/app`. Any thrown render error is a white screen; a bad URL shows the stock Next.js 404.
2. **The console is an empty shell until data arrives** – every list screen has the same generic empty state, and the "Overview" is a setup checklist that leaves ~40% of the viewport blank. There are no skeletons for most screens and no dashboards.
3. **Information architecture is inconsistent** – the same area is named three ways ("Workspace" / "Desk" / "Escalation desk"), nav groups don't match breadcrumbs, and Settings has two parallel navs.
4. **Mobile is only partly designed** – shell collapses sensibly, but several dense screens (settings tabs, tables, builder) were not designed for 390px.
5. **Accessibility basics are thin** – 10–11px text is used ~100 times, only 7 `aria-` attributes in the shell, no skip link.

---

## 2. Cross-cutting findings

### P0

| # | Gap | Evidence | Fix |
|---|-----|----------|-----|
| X1 | **No error boundaries.** A single bad API shape white-screens the whole page (Next dev overlay shown; in production, "This page couldn't load"). Seen on `/app/developer/*`. | `find src/app -name error.tsx` → none. Same for `global-error.tsx`, `not-found.tsx`, `loading.tsx`. | Add `app/error.tsx`, `app/app/error.tsx` (keeps sidebar, offers Retry + "Copy error ID"), `global-error.tsx`. Validate/normalise API responses at the `api()` boundary (e.g. zod or `?? []`). |
| X2 | **Unbranded 404.** `/nonexistent-page` shows the default black-on-white "404 \| This page could not be found." with no nav, logo or way home. | `d_nonexistent-page.png` | Branded `not-found.tsx` with search/links; a console-specific one inside `/app`. |

### P1

| # | Gap | Evidence | Fix |
|---|-----|----------|-----|
| X3 | **Naming drift for the same concept.** Sidebar: "Escalation desk"; page H1: "Desk"; breadcrumb: "Workspace / Escalation Desk"; route: `/workspace/omnichannel`. Sidebar group "Build & Manage" ↔ breadcrumb "Designer"; sidebar "Oversight" ↔ eyebrow "Supervise" (queues) ↔ route `/supervisor`. | `d_app_workspace_omnichannel.png`, `d_app_designer_voice-agents.png`, `m_app_supervisor_queues.png`, `lib/persona.ts:95,279` | Pick one term per concept; make breadcrumb, H1, nav label and route agree. |
| X4 | **Page header pattern is inconsistent.** Eyebrow present on Customers/Workflows/Voice agents/Settings, absent on Overview, Desk, Reports, Activity. Eyebrow vocabulary differs from nav groups. Header action sits at different heights (Reports button is taller than "New workflow"). | Screenshots above; 19 of ~40 page files pass `eyebrow`. | Make `PageHeader` mandatory-props: eyebrow derived from nav group automatically; fixed action slot. |
| X5 | **Empty states are generic and identical.** Same inbox icon for customers, workflows, voice agents, queues. Copy is good but there's no illustration, next-step link to docs, or sample data/"load demo data" option. Search box is shown above an empty list (nothing to search). | `d_app_customers.png`, `d_app_designer_workflows.png` | Hide search/filters when total = 0; per-screen icon; add secondary CTA ("Import customers", "Use a template"). |
| X6 | **Loading states mostly missing.** Only `app/page.tsx` and `list-shell.tsx` use skeletons; ~3 plain "Loading…" strings elsewhere; billing shows `—` and "Being set up" indistinguishable from "failed to load". | grep results; `d_app_settings_billing.png` | Skeleton per layout; distinguish loading / empty / error in every data component. |
| X7 | **Defensive rendering gaps.** Billing printed `undefined / undefined` seats when fields were missing. | `d_app_settings_billing.png` (mock-triggered) | Never interpolate raw API fields; format helpers with fallbacks. |
| X8 | **Native `window.confirm`** for "Cancel subscription". Breaks visual language, can't show consequences (date, what is lost), is un-styleable and blockable. | `settings/billing/page.tsx:378` | Use the existing `action-dialog` with destructive styling and the period-end date. |
| X9 | **Tiny type.** `text-[11px]` ×74, `text-[10px]` ×27, `text-[9px]` ×1 plus 13.5px body. Fails comfortable reading for long shifts; the design doc itself targets AA. | grep | Floor at 12px; reserve 11px for uppercase micro-labels only; add the "Comfortable" density mode the token doc promises. |
| X10 | **Accessibility baseline.** Only 7 `aria-` uses in `console-shell.tsx`; no skip-to-content link; `lg:hidden` role badge drops role info below 1024px; focus order of the sticky header not verified. | `console-shell.tsx` | Skip link, landmarks (`nav`, `main`) labelled, live region for toasts/presence changes, keyboard test of palette & drawer. |

### P2

| # | Gap | Fix |
|---|-----|-----|
| X11 | **"SIGNED IN Ada Okafor" block duplicates** the org switcher above it and the account menu at the bottom of the sidebar. | Merge into one identity area; keep org switcher on top, user menu at bottom. |
| X12 | **Theme control reads "System"** with a sun icon – unclear it's a theme switcher. | Icon-only with tooltip, or label "Theme: System". |
| X13 | **Same headset icon** for "Voice agents" and "Agents" (supervisor). | Distinct icons. |
| X14 | **Sidebar is taller than a 900px viewport**; Settings (and profile/logout) are clipped below the fold and need an inner scroll. A floating element overlapped the bottom of the sidebar in captures. | Collapse sections, pin Settings/profile to footer, make groups collapsible; remember state. |
| X15 | **Dark mode** exists (`next-themes`) but only 61 `dark:` classes across the app; hero/marketing and builder surfaces unverified. | Do a dark-mode pass of all screens. |

---

## 3. Screen-by-screen

### Public / marketing

| Screen | Observations | Gaps |
|---|---|---|
| `/` Home | Clear value prop, good dark hero, consistent section numbering (02–04), solid footer. | Hero mock UI (chat + voice panel) is ~15% opacity and right-clipped at 1440 — reads as a rendering glitch, text unreadable. Logo "kora cx" repeated as large wordmark directly above the H1 duplicates the nav logo. Section numbering starts at **02** (no 01 visible). No product screenshot, social proof, or metrics. Primary CTA "Let's talk" vs nav "Book a demo" vs section "Book a conversation" — three names for one action. Scroll-reveal leaves large blank bands if JS animation doesn't fire (full-page capture showed blank sections until scrolled; add a no-JS/`prefers-reduced-motion` fallback and check Reveal threshold). |
| `/product`, `/solutions*`, `/resources` | Consistent templates, correct headings. | Not deeply reviewed visually; same CTA-naming and imagery concerns. `/resources` and `/docs` are placeholders (docs says it's a preview until Mintlify is connected). |
| `/pricing` | Good structure, annual toggle, "save ~15%". | When billing catalog fails, cards show `—`, "Plan details load from the billing service." and a red "temporarily unavailable" — three cards of nothing, CTAs still say "Create an account". Needs a static fallback price list or one clear error with retry. "Most popular" badge overlaps card edge. |
| `/contact`, `/book-demo` | Form works as preview only; `/book-demo` silently redirects to `/contact`. | No actual submission ("Nothing was sent"); a public form that doesn't send is a P1 trust/lead-loss issue. Make the redirect explicit or give `/book-demo` its own scheduling UI. |

### Auth

| Screen | Observations | Gaps |
|---|---|---|
| `/login` | Clean, centered card, show-password, forgot link. | "Continue to workspace" is the sign-in button — fine, but dark button vs coral primary elsewhere is inconsistent. "Forgot password?" is small, low-contrast coral on white (< 4.5:1 likely). No SSO/passkey entry point visible even though passkeys are implemented. Footer text is monospace while everything else is Jakarta. |
| `/register` | Multi-step with strength meter and email validation. | Not captured past step 1; verify step progress indicator and error placement. |
| `/forgot-password`, `/reset-password`, `/verify-email`, `/setup-mfa`, `/accept-invite` | Render with correct headings. | `/mfa-verify` and `/select-organisation` bounce when visited directly (to `/login`, `/app`) — acceptable, but no message explaining why. Resend-code cooldown and expired-token states need visual review with real flows. |

### Console shell (all `/app/*`)

- Strengths: persistent sidebar, breadcrumbs, command palette hint (`⌘K`), notifications, role badge, collapse control, mobile drawer + search + bell.
- Gaps: see X3, X10–X14. Additionally: **no global presence indicator** for agents outside the desk page (presence "Offline" only exists on the Desk screen); **no help destination** visible behind the `?` icon without testing; **no environment/tenant switch affordance** apart from the org name block.

### Overview `/app`

- Setup checklist is well-designed (progress, ordered steps, one primary CTA).
- Gaps: after setup it is supposed to become "daily operations view" but nothing is built yet — there is no KPI, live-queue, or alert strip. The checklist consumes ~half the page and leaves a large empty canvas. Dark panel is the *only* high-contrast block in the console, which pulls attention from the actionable list on the right. Step 1 ("Add a contact centre") needs a visible reason why it's first (dependencies between steps: telephony needs a centre).

### Workspace

| Screen | Gaps |
|---|---|
| Desk `/workspace/omnichannel` | Two bare cards ("Offers — No offers." / "Call — Accept an offer…") fill ~15% of the screen. No guidance for going **Available** (status is Offline by default and easy to miss at top-right); no keyboard shortcuts, no audio/mic test, no queue/SLA context. The softphone dock and incoming-offer UI were not exercised (needs live LiveKit). |
| History, Performance | Headers render; empty. Need real chart/table design with sample data before judging. |
| Customers | Search field above empty state; no import/create action. List→detail flow unverified with data. |

### Insights

| Screen | Gaps |
|---|---|
| Activity | Not visually reviewed with rows. Needs filters (date, channel, status), saved views. |
| Reports | Four number tiles, all 0, and a paragraph. **No charts, no date-range, no channel/queue breakdown**; only Export CSV. "Counts … (including Simulation sessions)" mixes test and real data with no toggle. This is the weakest screen for a CX product. |

### Designer (Build & Manage)

| Screen | Gaps |
|---|---|
| Voice agents | Good empty-state copy; no templates/starter gallery; "New voice agent" appears twice (header + empty state — fine, but the header one should hide when empty). |
| Workflows | Copy says "Optional" three times; confusing whether workflows are core. Builder canvas (`@xyflow`) not evaluated with nodes — needs separate review (zoom, mini-map, validation, undo, mobile fallback "desktop only"). |
| Campaigns / New campaign | Renders; multi-step form and scheduling UX need data-driven review. |

### Supervisor

Queues, Agents, Approvals, QA Studio render with consistent list-shell pattern. Gaps: Queues' "New queue" button wraps *above* the search on mobile and duplicates the empty-state button; no live board (waiting, SLA, agents available) even though that is the supervisor's primary need (see `research/sprints/S19-supervisor-floor-ux.md`); Approvals needs risk/diff presentation; QA Studio needs scorecard/transcript layout — all unverifiable without data.

### Settings

- Two navs: sidebar "Settings" group **and** a horizontal 9-tab bar. On 1440px the tab bar nearly fills the row; on mobile it will overflow (horizontal scroll with no scroll affordance). Pick one: a left sub-nav inside Settings, or tabs only.
- **Team & roles:** table header renders with **no empty row or "you" row** — looks broken. Role permission cards are a good idea but the bullets are inconsistent (Owner has 3, Admin 4) and don't say what is *denied*.
- **Billing:** `Change plan` is disabled with no plan selected and no plan cards visible ("Choose a plan" shows nothing selectable). Credits area leads with a bare `—`. "Being set up" for billing account is ambiguous. Native confirm on cancel (X8).
- **Telephony:** two long forms stacked; labels in default weight look different from other settings (no placeholders on Account SID/Auth Token); disabled primary buttons give no hint what is missing; "WhatsApp voice is not enabled… Contact your admin" is shown to the **owner** (who *is* the admin). Secrets fields need show/hide and "never shown again" hint.
- **Messaging, Integrations, Compliance, Security, Contact centres, Organisation:** render and are consistent; not stress-tested with data.

### Developer

- API keys / Webhooks: **crash on unexpected response** (X1). Need empty/error states, "secret shown once" modal with copy + download, scope presets, last-used column, IP allow-list hints.

### Profile

- Renders. Needs: avatar, language/timezone, notification prefs link, active sessions, passkeys list.

---

## 4. Mobile (390px) specific (pass 1; see L13 for live results)

- Shell collapses correctly: hamburger, search icon, bell; page padding sensible (`m_app.png`, `m_app_supervisor_queues.png`). No page horizontally overflowed in the captures.
- Gaps: header action buttons stack **above** the search and become full content-width blocks instead of a floating/top-right action; settings tab bar and any table need horizontal-scroll affordance; Desk and workflow builder need an explicit "best on desktop" or a purpose-built mobile view; touch targets for 28–32px icon buttons in the header are below the 44px guideline.

---

## 5. Prioritised roadmap

**Sprint 1 – make it safe (P0/P1, ~2–3 days)**
1. `error.tsx` / `global-error.tsx` / `not-found.tsx` / `loading.tsx` (X1, X2, X6).
2. Normalise API responses at the client boundary; fix Developer pages (X1, X7).
3. Replace `window.confirm`; fix Team empty row; Billing plan picker and loading states (X8, Team, Billing).
4. Pricing fallback; make Contact form really submit or label it as not live (Public).

**Sprint 2 – make it consistent (P1)**
5. Single naming scheme + breadcrumb/H1/nav alignment (X3).
6. `PageHeader`/`ListShell` contract: eyebrow, action slot, hide search when empty (X4, X5).
7. Settings navigation: one pattern (Section 3 Settings).
8. Type floor 12px and a11y pass: skip link, landmarks, contrast of coral-on-white links (X9, X10).

**Sprint 3 – make it useful (P1/P2)**
9. Overview → real operations dashboard after setup; Reports charts, range and channel filters.
10. Desk onboarding (go-available prompt, mic test, shortcuts); supervisor live board.
11. Mobile pass for settings, tables, header actions; sidebar collapsible groups (X14).
12. Dark-mode and density-mode pass (X15).

## 6. Not yet reviewed (needs the real API + seed data)

Populated lists and detail pages (customers/[id], interactions/[id], approvals/[id], qa-studio/[id], queues/[id], agents/[id], campaigns/[id]), workflow canvas, voice-agent config form and test session, live desk with incoming offer/softphone/wrap-up drawer/transfer dialog, intervention banner, notifications popover, command palette, onboarding journey completion, registration steps 2–3, MFA flows, and agent/supervisor/finance personas (RBAC views).

Recommended next step: bring up the API with seed data and re-run the capture so these can be reviewed with real content.

## 7. Reproducing the capture

A Playwright script drove Chromium against `http://localhost:3000` with `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` and stubbed API responses (`/auth/refresh`, `/auth/me`, `/organisations/me`, everything else → empty page). Set the stub's `role` to `agent`/`supervisor`/`finance` to review persona-gated navigation.
