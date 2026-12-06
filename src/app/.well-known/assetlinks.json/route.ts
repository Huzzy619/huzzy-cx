import { assetLinks } from "@/lib/app-links";

export const dynamic = "force-dynamic";

export function GET() {
  const body = assetLinks();
  if (!body) return new Response("Not found", { status: 404 });
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
