/**
 * API & product docs base. Point NEXT_PUBLIC_DOCS_URL at your Mintlify
 * host when ready (e.g. https://docs.kora.cx). Until then, links stay
 * on-site under /docs as placeholders.
 */
export const DOCS_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_DOCS_URL?.replace(/\/$/, "")) ||
  "/docs";

export function docsUrl(path = ""): string {
  const cleaned = path.replace(/^\//, "");
  return cleaned ? `${DOCS_BASE}/${cleaned}` : DOCS_BASE;
}

export const apiDocs = [
  {
    title: "Getting started",
    description: "Create a workspace key, authenticate, and make your first request.",
    href: docsUrl("getting-started"),
    tag: "Guide",
  },
  {
    title: "Authentication",
    description: "API keys, scoped tokens, and recommended rotation practices.",
    href: docsUrl("api/authentication"),
    tag: "API",
  },
  {
    title: "REST API reference",
    description: "Endpoints for interactions, customers, workflows, and campaigns.",
    href: docsUrl("api/reference"),
    tag: "API",
  },
  {
    title: "Webhooks",
    description: "Event delivery, signatures, retries, and the dead-letter queue.",
    href: docsUrl("api/webhooks"),
    tag: "API",
  },
  {
    title: "Voice & telephony",
    description: "SIP trunks, media handling, and voice agent configuration.",
    href: docsUrl("voice"),
    tag: "Guide",
  },
  {
    title: "SDKs & examples",
    description: "Client libraries and sample apps for common integrations.",
    href: docsUrl("sdks"),
    tag: "SDK",
  },
] as const;
