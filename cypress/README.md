# Cypress E2E (local)

Functional end-to-end coverage for Kora CX console + marketing against a real local API.

## What this suite asserts

Not page-load smoke only. Specs exercise:

- Auth register/login/logout, password reset, MFA TOTP challenge, invites, multi-org switch
- RBAC PersonaGate per role
- Settings CRUD (org, team invite/suspend and Free-plan seat refusal, security password, centres, trunks and number routing, integrations tabs, billing, compliance export), with the sidebar as the only settings nav
- Billing: payments-disabled state, preset top-up (amount + idempotency key), custom-amount validation. The spec patches `/billing/status` to enable the form and stubs the top-up request
- Designer create/save/publish voice agents, test-chat, workflow create and editor behaviour, campaigns
- Escalation desk: presence, seeded offer accept/reject, call dock, wrap-up
- Supervisor queues; approvals (real reject, 503 when the workflow can't be notified, ineligible roles disabled); quality reviews (scored and not-yet-scored)
- Customers, activity, history, reports and interaction detail (including Listen live permissions) from seeded data
- Developer API keys and webhooks on Free and Starter plans
- App shell: 404, command palette, `/app/setup` redirect

Quarantined / partial: hardware WebAuthn, real Paystack card entry, LiveKit audio quality (accept may fall back to a synthetic join payload if LiveKit mint fails). Chrome is launched with a fake microphone so the desk can join a local LiveKit room.

## Prerequisites

1. **API** (`../huzzy-cx-api`):

   ```bash
   docker compose up -d
   curl -sf http://localhost:8000/readyz
   ```

2. **Web** (this package):

   ```bash
   NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 npm run dev
   ```

3. Optional secrets (`cy.env` / `cypress.env.json`). Public API URL is `expose.apiBaseUrl` in `cypress.config.ts` (`Cypress.expose`).

   ```bash
   cp cypress.env.json.example cypress.env.json
   ```

## Run

```bash
npm run cy:open
npm run cy:run
```

## Helpers

| Helper | Purpose |
|--------|---------|
| `cy.loginSession(role)` | Cached auth via `cy.session` + refresh cookie |
| `cy.apiRegister` / `cy.apiLogin` | Direct API bootstrap |
| `cy.task('db:latestOtp')` | Known email OTP in Postgres |
| `cy.task('db:verifyEmail')` | Mark email verified in DB (avoids /email/verify IP throttle) |
| `cy.task('db:clearAuthThrottles')` | Clear OTP/email-verify throttle keys for UI verify flows |
| `cy.task('db:setOrganisationPlan')` | Set the org plan, e.g. to raise the Free seat cap so invites/RBAC personas work |
| `cy.pickSelectOption` | Radix Select pick + wait for listbox close |
| `cy.selectByLabel` | Radix Select chosen by keyboard (use when clicking an option does nothing) |
| `cy.setPlan` | Change the test org's plan (`apiRegister` puts new orgs on Business) |
| `cy.seedQualityReview` | Quality evaluation for a seeded interaction |
| `cy.enrollTotp` / `cy.totpCode` | MFA seed + current code |
| `cy.seedDeskOffer` | Offered desk assignment for an agent |
| `cy.seedApproval` | Pending high-risk refund for approvals |
| `cy.seedCustomerInteraction` | Customer + completed interaction |
| `cy.createPublishedVoiceAgent` | Centre + agent + version + publish |

Prefer `data-cy` selectors; add them when a control is unstable.
