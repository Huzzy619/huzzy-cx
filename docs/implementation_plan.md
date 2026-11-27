> **Target design, not current behaviour (note added 26 Nov 2026).** Parts of this are not built, including Whisper and Barge-In supervision. For what the app does today see the [README](../README.md#console) and the [UI audit](ui-ux-audit.md).

# Kora CX — Next.js Frontend Implementation Plan

**Version:** 0.1  
**Date:** 12 October 2026  
**Audience:** Product, design, frontend, backend, and platform engineering  
**Companion documents:** Kora CX PRD v0.2; backend implementation blueprint

## 1. Outcome

Build one fast, accessible, enterprise-grade web application with two deliberately separate experiences:

1. **Public site:** premium marketing pages that establish trust and convert qualified enterprise leads.
2. **Authenticated Kora CX console:** an operations application for agents, supervisors, administrators, compliance reviewers, and finance approvers.

The frontend must not become a second backend. Django/Ninja remains the source of truth for tenant isolation, permissions, interaction state, routing, workflow execution, and financial approvals. Next.js is responsible for the user experience, authenticated session shell, rendering strategy, API consumption, real-time presentation, and browser-specific media controls.

---

## 2. Product surface and release sequence

| Release | User-facing outcome | Backend dependency |
|---|---|---|
| Foundation | Public site, authentication shell, design system, API client | Stable OpenAPI contract and production authentication |
| Agent operations | Presence, assigned interaction, customer context, dispositions | Agent/presence/assignment/interaction APIs |
| Supervisor operations | Queue health, live agent state, interaction detail, reports | WebSocket/event stream and reporting APIs |
| Voicebot administration | Voice-agent versions, approved tools, policy configuration | Voice-agent CRUD/publish API |
| Workflow builder | Versioned visual workflow drafting and publication | Workflow-definition, validation, and execution APIs |
| Campaigns and WFM | Callback/campaign management, schedules, forecasts | Campaign and workforce APIs |
| Financial approvals | Request, evidence, approver inbox, reconciliation state | Financial-action and approval APIs |

Do not build screens that invent durable state because a backend capability is still absent. Use feature flags and clearly labelled prototype data only in isolated development/demo environments.

---

## 3. Recommended technical stack

Use the latest **stable** release of every library at implementation time; pin exact versions in `pnpm-lock.yaml` and update them through a controlled dependency cadence.

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js, App Router, React, TypeScript | Server-rendered public content; streaming; nested layouts; typed full-stack application structure |
| Package manager | pnpm workspaces | Fast, disk-efficient, strict dependency isolation, appropriate for a shared design-system package |
| Styling | Tailwind CSS + CSS variables | Fast composition and a maintainable token-based design system |
| Component base | shadcn/ui | Ownable, composable source components rather than a large opaque design system |
| Accessible primitives | shadcn-selected Base UI/Radix primitives | Keyboard, focus, dialog, menu, popover, and form behaviour handled consistently |
| Server state | TanStack Query | Caching, mutation lifecycle, invalidation, optimistic UI, retries, and paginated operational data |
| API contract | `openapi-typescript` + `openapi-fetch` | Generated types directly from Django Ninja OpenAPI; no hand-written duplicate API types |
| Client validation | Zod + React Hook Form | Typed forms, schema validation, efficient uncontrolled form inputs |
| Local UI state | Zustand, only where needed | Small ephemeral stores for panels, filters, layout, and workflow-canvas state; never duplicate server state |
| Tables | TanStack Table + TanStack Virtual | Fast, accessible, fully controlled tables for interactions, audit, campaigns, and approvals |
| Charts | Recharts, lazy-loaded | Straightforward operational charts; render only on report/dashboard routes |
| Workflow canvas | `@xyflow/react` | Purpose-built controlled node/edge canvas for the visual workflow builder |
| Realtime voice UI | `livekit-client` + `@livekit/components-react` | Browser call controls, connection state, media devices, and room state using supported LiveKit primitives |
| Icons | Lucide | Consistent, tree-shakeable icon set |
| Animation | Motion, public site only by default | High-quality but restrained landing-page interactions; avoid animation in dense operations screens |
| Unit/component tests | Vitest + Testing Library | Fast feedback on components, hooks, permission gates, and formatting helpers |
| End-to-end tests | Playwright | Browser, role, journey, visual, accessibility, and workflow-critical tests |
| Error monitoring | Sentry or equivalent | Client/server error capture with PII scrubbing and release tracking |
| Product analytics | Privacy-reviewed analytics provider | Public-site conversion and console adoption; do not send customer interaction content |

Next.js App Router is the right default because pages and layouts are server-rendered by default and support efficient navigation, prefetching, streaming, and client transitions. [Next.js documentation](https://nextjs.org/docs/app/getting-started), [navigation guide](https://nextjs.org/docs/app/getting-started/linking-and-navigating)

Use shadcn/ui as a source-owned component layer rather than treating it as a product design system by itself. [shadcn/ui Next.js guidance](https://ui.shadcn.com/docs/installation/next)

---

## 4. Repository and package structure

Create a dedicated frontend repository initially: `huzzy-cx-web`. Use a pnpm workspace so the public site and operations console share a single design system and API package.

```text
huzzy-cx-web/
├── apps/
│   └── web/                         # Next.js app
│       └── src/
│           ├── app/
│           │   ├── (marketing)/
│           │   ├── (auth)/
│           │   ├── (console)/
│           │   ├── api/             # minimal BFF / token routes only
│           │   ├── layout.tsx
│           │   └── globals.css
│           ├── features/            # domain-owned UI modules
│           ├── components/          # shared composed components
│           ├── lib/                 # API, auth, utilities, config
│           └── styles/
├── packages/
│   ├── ui/                          # tokens and reusable primitives
│   ├── api-client/                  # generated OpenAPI types/client
│   ├── config/                      # lint, TypeScript, Tailwind presets
│   └── test-utils/
├── e2e/
├── scripts/
├── pnpm-workspace.yaml
└── turbo.json                       # optional task orchestration; add only if needed
```

### Dependency rules

- `features/*` own domain-specific components, hooks, queries, schemas, and tests.
- `packages/ui` must not call APIs or import business features.
- API types are generated; feature modules may compose request/response types but must not redefine backend entities.
- Server Components fetch public/initial content; Client Components handle interactions, audio, canvas editing, and live data.
- No global store for API data. TanStack Query owns remote state.
- No raw `fetch` calls scattered across components. Use the typed API client and feature query hooks.

---

## 5. Application route map

### 5.1 Public marketing routes

```text
/                           Home
/product                    Product overview
/solutions/fintech          Fintech solution page
/solutions/contact-centres  Contact-centre operations page
/platform/voice-ai          LiveKit/LangGraph voice AI explanation
/platform/workflows         Workflow automation explanation
/platform/security          Security, privacy, and auditability
/integrations               Telephony, CRM, ticketing, and API positioning
/resources                  Articles, guides, reports
/resources/[slug]           SEO-ready resource detail
/company/about              Company page
/contact                    Enterprise contact / demo request
/book-demo                  Qualification form and calendar handoff
/legal/privacy
/legal/terms
/legal/security
```

### 5.2 Authenticated console routes

```text
/login
/select-organisation

/app                         Role-aware home dashboard
/app/inbox                   Agent interaction inbox
/app/interactions/[id]       Interaction detail and timeline
/app/queues                  Queue list and live state
/app/queues/[id]             Queue operations and policy
/app/customers/[id]          Authorised customer record
/app/voice-agents            Voice-agent list
/app/voice-agents/[id]       Agent versions, tools, evaluation, history
/app/workflows               Workflow list
/app/workflows/[id]          Visual workflow builder
/app/workflows/[id]/runs     Workflow execution history
/app/campaigns               Outbound campaigns and callbacks
/app/campaigns/[id]          Campaign audience, attempts, metrics
/app/workforce               Schedules, availability, forecast
/app/approvals               Approval inbox
/app/financial-actions/[id]  Evidence, decisions, execution, reconciliation
/app/reports                 Operational and AI reports
/app/audit                   Audit explorer
/app/settings                Organisation/contact-centre configuration
```

Routes must use server-side permission checks before rendering privileged pages. Client-side hidden navigation is not an access-control mechanism.

---

## 6. Design system and visual direction

### Product character

Kora CX should feel calm, precise, premium, and operationally trustworthy—not noisy, generic, or excessively futuristic.

**Marketing:** cinematic but credible; large typography, purposeful product previews, restrained motion, deep ink/navy foundation with a warm signal colour, and genuine product-led stories.

**Console:** information-dense but breathable; crisp hierarchy, persistent state visibility, high contrast, fast actions, and unmistakable success/warning/error states.

### Design tokens

Define semantic tokens, not feature-specific colours:

```text
--background / --foreground
--surface / --surface-raised / --surface-muted
--primary / --primary-foreground
--success / --warning / --danger / --info
--border / --focus-ring
--status-available / --status-busy / --status-offline
--queue-normal / --queue-risk / --queue-critical
```

Use an 8px spacing rhythm, shared radius/shadow tokens, responsive typography, dark mode from the beginning, and system font fallbacks. Use `next/font` for public-site fonts and avoid blocking third-party font delivery.

### Reusable UI primitives

- Application shell, top bar, side navigation, command palette, breadcrumb.
- Page header, filter bar, tabs, empty state, error state, loading skeleton.
- Status badge, metric card, avatar, activity timeline, audit event row.
- Data table, virtualised list, date-range picker, saved filter selector.
- Confirmation dialog, approval dialog, inline validation, toast notification.
- Permission gate and feature-flag gate.

All destructive, financial, publish, and transfer actions require an explicit confirmation state showing the affected customer/resource and consequence.

---

## 7. Public-site implementation plan

### 7.1 Conversion architecture

Each marketing page should answer, in order:

1. What Kora CX does.
2. Who it is for.
3. Which painful operational outcome it improves.
4. Why it is reliable and safe for a regulated enterprise.
5. What the visitor should do next.

The primary CTA is **Book a demo**. The secondary CTA is **Explore the platform** or **Talk to an expert**. Avoid consumer-style free-trial language until the sales motion supports it.

### 7.2 Home page structure

```text
Navigation
Hero: precise promise + product animation/visual + CTA
Trust bar: security/enterprise proof only when substantiated
Problem-to-outcome section
Interactive product preview: interaction → verified tool → handoff
Platform pillars: voice, workflow, operations, governance
Fintech use-case panel
Architecture/security proof points
Integration story
Metrics/value story, labelled as illustrative until customer evidence exists
Final CTA
Footer
```

### 7.3 Landing-page performance rules

- Use React Server Components and static generation where possible.
- Ship a minimal JavaScript payload above the fold.
- Lazy-load charts, video, 3D, workflow demos, and motion-heavy sections.
- Use `next/image`, responsive image sizes, modern formats, and explicit dimensions.
- Use `next/font`; avoid large externally hosted font chains.
- Use motion only for interaction feedback, progressive reveal, or diagram explanation—not decoration.
- Track Core Web Vitals and prevent new marketing components from regressing them.

### 7.4 SEO and trust

- Unique metadata, canonical URLs, Open Graph images, schema markup, sitemap, and robots policy.
- Resource pages authored as MDX/content collections with server-rendered output.
- Security page must be factual: describe controls and roadmap, not unearned certifications.
- Demo form submissions must have rate limiting, CAPTCHA/abuse control if needed, consent copy, and a server-side route that never exposes CRM credentials.

---

## 8. Operations-console implementation plan

### 8.1 Agent inbox

The agent view is the first operational vertical slice.

Required modules:

- Presence selector and heartbeat state.
- Assigned/queued interaction list with filters.
- Incoming interaction offer modal.
- Interaction workspace with customer context, interaction timeline, knowledge panel, verified tool outcomes, notes, transfer, disposition, and AI summary review.
- Connection and media-device status.

When browser-based voice is enabled, use LiveKit’s maintained React components/hooks for low-level media state rather than reimplementing device or track state. [LiveKit React components](https://docs.livekit.io/reference/components/react/), [LiveKit best practices](https://docs.livekit.io/reference/components/react/guide/)

### 8.2 Interaction detail

Use a three-panel desktop layout:

```text
Left: interaction timeline / queue / customer history
Centre: active call controls, transcript, notes, and disposition
Right: verified customer facts, knowledge results, AI assistance, actions
```

On small screens, collapse into tabs/drawers; do not attempt to reproduce the dense desktop workspace unchanged.

### 8.3 Supervisor dashboard

Display live, actionable information first:

- Queue depth, wait risk, oldest interaction, service-level risk.
- Available/busy/after-call/offline agents.
- Transfers, abandonments, handoff failures, provider/AI incidents.
- Drill-down to a queue, interaction, agent, or workflow execution.

Use WebSocket events for live updates and reconcile periodically through query refetches. The WebSocket is a notification channel; the backend API remains authoritative.

### 8.4 Voice-agent administration

Provide:

- Draft/version/publish/rollback lifecycle.
- Allowed tools, language, greeting, escalation, and recording policy.
- Explicit warning when a change affects newly initiated sessions only.
- Version history, audit metadata, evaluation results, and test-call environment.

Never expose raw provider credentials, model keys, or unrestricted prompt injection surfaces in the UI.

### 8.5 Workflow builder

Use `@xyflow/react` with controlled nodes and edges. It is designed for custom node-based interfaces and supports the needed canvas interactions. [React Flow documentation](https://reactflow.dev/learn)

Builder layout:

```text
Left: node palette and workflow templates
Centre: canvas, minimap, zoom, keyboard shortcuts
Right: selected-node configuration and validation errors
Bottom: execution/test panel and publish history
```

Rules:

- The frontend creates only backend-supported node types.
- It sends the complete graph to the backend validation endpoint.
- Backend validation errors are mapped to the exact node/edge in the canvas.
- Autosave remains a draft only; publishing is a deliberate, confirmed action.
- Workflow execution logs render as an inspectable timeline, not only raw JSON.

### 8.6 Campaigns, workforce, and approvals

Use table-first interfaces for operational data, with filters that survive navigation and can be shared by URL.

- **Campaigns:** status, audience, suppression outcome, call attempts, results, pause/resume controls.
- **Workforce:** schedules, availability exceptions, queue forecast, staffing recommendation, filterable interval view.
- **Approvals:** priority inbox, evidence panel, policy/limit explanation, approve/reject confirmation, immutable decision history.

For high-risk financial actions, prefer clarity over speed: surface identity-verification state, transaction evidence, policy version, separation-of-duties constraints, and external execution state before an approver decides.

---

## 9. Data, authentication, and real-time strategy

### 9.1 API client

Generate TypeScript types from Django Ninja’s OpenAPI document on every backend contract change.

```text
Django Ninja OpenAPI → openapi-typescript → packages/api-client → feature hooks
```

Use `openapi-fetch` as the low-level typed client and write TanStack Query hooks in each feature module. `openapi-typescript` and related tools support generated types and fetch/query integrations. [OpenAPI TypeScript documentation](https://openapi-ts.dev/readme)

### 9.2 Authentication

- Prefer secure, HTTP-only, same-site cookies issued through the chosen OIDC/session flow.
- Keep access tokens out of `localStorage`.
- Use a Next.js server-side session/BFF layer only when it reduces browser exposure or simplifies same-origin controls; do not duplicate backend business rules.
- Pass active organisation selection through a validated backend mechanism.
- On role/tenant change, clear sensitive query caches and disconnect relevant realtime subscriptions.

### 9.3 Query policy

| Data type | Strategy |
|---|---|
| Marketing content | Server-rendered/static with controlled revalidation |
| Console initial page data | Server-side prefetch/hydration where useful |
| Operational lists | TanStack Query with pagination, filtering, and cache keys scoped to organisation |
| Live queue/interaction state | WebSocket event invalidation or patch + periodic authoritative refetch |
| Canvas draft state | Local Zustand store + debounced draft save |
| Forms | React Hook Form + Zod, submitting through typed mutations |

### 9.4 Real-time policy

- One authenticated dashboard WebSocket for Kora CX application events.
- LiveKit connection only when an agent is participating in browser-based voice.
- Use exponential reconnect backoff and clear connection-state indicators.
- Refetch authoritative resources after reconnect.
- Do not put full customer records, recordings, or transcripts in broadcast messages.

---

## 10. Performance and accessibility requirements

### Performance budgets

- Public home route: target excellent Core Web Vitals on mid-range mobile hardware and a constrained mobile connection.
- Console route transition: render useful chrome immediately; stream/lazy-load heavy panels.
- Interaction inbox: virtualise long lists and avoid broad state subscriptions.
- Workflow builder: memoise nodes/edges, avoid rendering hidden panels, and throttle layout/autosave work.
- Reports: server-side filtering and aggregation; lazy-load chart modules.

TanStack Table is appropriate for operational tables because it is headless and keeps the product in control of markup, behaviour, and styling; pair it with virtualisation for high-volume views. [TanStack Table overview](https://tanstack.com/table/latest/docs/overview)

### Accessibility baseline

- Keyboard access to all controls, including workflow canvas and call controls.
- Visible focus states and semantic labels.
- Status changes announced through appropriate live regions.
- Colour is never the only status indicator.
- Dialog focus traps and escape behaviour.
- Minimum contrast targets aligned to WCAG AA.
- Reduced-motion support.
- Test critical flows with keyboard-only and screen-reader workflows.

---

## 11. Testing and quality plan

### Automated quality gates

```text
TypeScript strict mode
ESLint + formatting
Generated OpenAPI client freshness check
Unit/component tests
Accessibility assertions
Playwright end-to-end tests
Production build and bundle analysis
Dependency/security scanning
```

### Priority end-to-end journeys

1. Enterprise lead submits a demo request from the public site.
2. Agent signs in, selects an organisation, changes presence, and receives an interaction offer.
3. Agent opens interaction context, reviews a verified tool result, dispositions the interaction, and reviews AI output.
4. Supervisor observes a queue event and drills into the interaction.
5. Administrator creates, validates, publishes, and rolls back a voice-agent/workflow version.
6. Workflow builder surfaces server validation errors on the relevant node.
7. Approver reviews and rejects/approves a financial-action request with separation-of-duties enforcement.
8. Cross-tenant navigation or manually altered URLs never expose another organisation’s data.

Use Playwright for these cross-browser flows. Its test runner supports isolated browser contexts, parallel runs, traces, and UI debugging. [Playwright testing documentation](https://playwright.dev/docs/writing-tests)

---

## 12. Delivery plan

### Phase 0 — Product and API alignment

- Finalise API ownership and OpenAPI generation process.
- Define user roles, route permissions, and empty/loading/error states.
- Establish tokens, component inventory, content style, and brand direction.
- Produce Figma-ready wireframes for public site, inbox, supervisor dashboard, and workflow builder.

**Exit:** approved information architecture and design-system foundation.

### Phase 1 — Frontend foundation and public site

- Bootstrap Next.js, pnpm workspace, strict TypeScript, Tailwind, shadcn/ui, testing, and error monitoring.
- Build design tokens, public layouts, navigation, footer, metadata, demo form, and flagship landing pages.
- Establish authentication shell, permission gates, typed API generation, query client, and environment configuration.

**Exit:** production-quality public site and secure, empty authenticated shell.

### Phase 2 — Agent operations vertical slice

- Build inbox, interaction detail, customer context, presence controls, disposition flow, and loading/error states.
- Integrate the first interaction/presence APIs.
- Add LiveKit browser controls when the backend supports browser-agent voice.

**Exit:** an agent can complete the supported interaction lifecycle without developer tooling.

### Phase 3 — Supervisor and realtime operations

- Add queue dashboard, live status, interaction timeline, operational alerts, and reporting tables.
- Add WebSocket event handling and reconnection behaviour.

**Exit:** supervisors can operate a pilot queue from the console.

### Phase 4 — Voice-agent and workflow administration

- Add voice-agent version management, configuration forms, publishing, audit history, and test-call flows.
- Implement React Flow builder, draft autosave, validation mapping, publish confirmation, and execution viewer.

**Exit:** an authorised administrator can configure the first supported workflow without code changes.

### Phase 5 — Campaign, workforce, and financial approvals

- Implement callback/campaign screens, schedule/forecast views, approval inbox, evidence view, and reconciliation states.
- Add explicit role and policy UX for sensitive actions.

**Exit:** operational and approval workflows are usable, auditable, and test-covered.

---

## 13. Definition of done

The frontend is ready for a controlled fintech pilot when:

- Public marketing routes are performant, responsive, accessible, and conversion-instrumented.
- Console routes are protected by real authentication and server-enforced tenant/role checks.
- Agents can operate the supported call workflow from the browser.
- Supervisors can see current queue/agent status and investigate an interaction.
- All API access is typed from the backend OpenAPI contract.
- Realtime status handles disconnect, reconnect, and stale-state recovery visibly.
- Sensitive actions require confirmation, show policy/evidence, and never rely on client-only permission checks.
- Core flows pass Playwright tests in supported browsers.
- Console and public pages meet agreed performance and accessibility budgets.
- No sensitive customer data, recordings, raw tokens, or model credentials are exposed in browser logs, analytics, or error reports.

---

## 14. Initial dependency set

```text
next react react-dom typescript
tailwindcss
shadcn/ui generated components
@tanstack/react-query @tanstack/react-table @tanstack/react-virtual
openapi-typescript openapi-fetch
zod react-hook-form @hookform/resolvers
zustand
@xyflow/react
@livekit/components-react @livekit/components-styles livekit-client
lucide-react
recharts
motion
vitest @testing-library/react @testing-library/user-event
@playwright/test
```

Install dependencies only as the corresponding feature begins. In particular, defer LiveKit browser packages until browser-based human-agent calling is part of the active backend vertical slice, and defer React Flow until the workflow API is ready.
