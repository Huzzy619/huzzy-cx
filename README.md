# Kora CX

Kora CX is a customer-operations platform concept bringing voice AI, people, and workflows together.

## Run locally

The console talks to the API in `../huzzy-cx-api`. Start that first (see its README), then:

```bash
npm install
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The public site is served at `/`; the operations console is at `/app` and requires sign-in.

## Console

The console reads and writes real tenant data through the API. Navigation is the sidebar only, including the Settings group.

- **Escalation desk** (`/app/workspace/omnichannel`): one canvas for offers, caller identity, timeline, a LiveKit call dock, tools, transfer and wrap-up.
- **Records:** customers, activity, history, interaction detail and reports. Supervisors can **Listen live** (listen-only) to an in-progress interaction.
- **Oversight:** queues, agents, quality reviews and approvals.
- **Build and manage:** voice agents with chat test, the workflow editor, campaigns, and number/channel routing.
- **Platform and settings:** API keys, webhooks (every plan, including Free), billing and the other settings pages.

## Known limits

- Overview's four traffic metrics are hard-coded placeholders; they do not yet read interaction data.
- Automatic quality grading is not built, so calls and chats are not scored. Quality reviews are read-only and appear only once recorded.
- Only listen-only supervision is supported. There is no whisper, barge-in or takeover.
- Desk transfer moves an interaction to another queue without a handover note.
- The public contact form sends nothing, and `/docs` is a stand-in.
- Live carrier calls and live messaging providers have not been verified end to end. Browser tests use seeded data and a local LiveKit server.

`docs/ui-ux-audit.md` records the UI audit, what was fixed and what is still open.

## Checks

```bash
npm run typecheck
npm run build
npm run cy:run   # needs the API and web app running; see cypress/README.md
```
