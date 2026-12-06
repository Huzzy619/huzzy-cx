import { appleAppSiteAssociation } from "@/lib/app-links";

// Read per deployment at request time; iOS fetches this through Apple's CDN, which caches it.
export const dynamic = "force-dynamic";

export function GET() {
  const body = appleAppSiteAssociation();
  if (!body) return new Response("Not found", { status: 404 });
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
