import { notFound, redirect } from "next/navigation";

const legacyPrefixes: Record<string, string> = {
  workflows: "/app/designer/workflows",
};

export default async function LegacyNestedRedirect({ params }: { params: Promise<{ section: string; id: string; rest: string[] }> }) {
  const { section, id, rest } = await params;
  const base = legacyPrefixes[section];
  if (!base) notFound();
  redirect(`${base}/${id}/${rest.join("/")}`);
}
