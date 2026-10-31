# Kora CX

Kora CX is a customer-operations platform concept bringing voice AI, people, and workflows together.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The public site is served at `/`; the UI-only operations console prototype is at `/app`. Console content is illustrative and is not connected to an API.

## Preview routes

The console includes an interaction inbox and review, customer context, queue and campaign records, workforce and reporting views, approvals, audit history, voice-agent version previews, and a local workflow canvas. On the inbox, presence changes and simulated interaction offers demonstrate the planned agent flow; they do not connect a call or update a real queue. Destructive or sensitive decisions are confirmation-gated and remain local to the preview.

Authentication, organisation access enforcement, persistence, API-backed records, realtime events, and voice/media connections are not implemented. Do not use the illustrative customer, operational, or approval data as real information.

## Checks

```bash
npm run typecheck
npm run build
```