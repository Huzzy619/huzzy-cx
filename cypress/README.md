# Cypress E2E (local)

Functional end-to-end coverage for Kora CX console + marketing against a real local API.

## What this suite asserts

Not page-load smoke only. Specs exercise:

- Auth register/login/logout, password reset, MFA TOTP challenge, invites, multi-org switch
- RBAC PersonaGate per role
- Settings CRUD (org, team invite/suspend, security password, centres, trunks, integrations tabs, billing top-up initiation, compliance export)
- Designer create/save/publish voice agents, test-chat, workflow create/validate/save, campaigns
- Desk presence + seeded offer accept/reject + wrap-up
- Supervisor queues, approvals reject flow
- Customers/activity/interaction detail from seeded data
- Developer API key create/revoke

Quarantined / partial: hardware WebAuthn, real Paystack card entry, LiveKit audio quality (accept may fall back to a synthetic join payload if LiveKit mint fails).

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
| `cy.task('db:setOrganisationPlan')` | Raise free-plan seat cap so invites/RBAC personas work |
| `cy.pickSelectOption` | Radix Select pick + wait for listbox close |
| `cy.enrollTotp` / `cy.totpCode` | MFA seed + current code |
| `cy.seedDeskOffer` | Offered desk assignment for an agent |
| `cy.seedApproval` | Pending high-risk refund for approvals |
| `cy.seedCustomerInteraction` | Customer + completed interaction |
| `cy.createPublishedVoiceAgent` | Centre + agent + version + publish |

Prefer `data-cy` selectors; add them when a control is unstable.
