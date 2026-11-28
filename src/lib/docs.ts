/**
 * API & product docs base. Point NEXT_PUBLIC_DOCS_URL at your Mintlify
 * host when ready (e.g. https://docs.kora.cx). Until then, links stay
 * on-site under /docs as placeholders.
 */
export const DOCS_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_DOCS_URL?.replace(/\/$/, "")) ||
  "/docs";

/** True when NEXT_PUBLIC_DOCS_URL points at a hosted docs site (Mintlify). */
export const DOCS_HOSTED = DOCS_BASE.startsWith("http");

/**
 * The live, generated API reference (django-ninja OpenAPI UI) until Mintlify renders the same
 * OpenAPI document (ACT-54).
 */
export function apiReferenceUrl(): string {
  if (DOCS_HOSTED) return docsUrl("api/reference");
  const api = (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "")) || "";
  return api ? `${api}/api/v1/docs` : docsUrl("api/reference");
}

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
    description: "Client libraries and sample apps. Not published yet; use the REST API and webhooks today.",
    href: docsUrl("sdks"),
    tag: "Coming soon",
  },
] as const;
