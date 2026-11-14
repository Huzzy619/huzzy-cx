"use client";

import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings-nav";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { tenantApi, tenantPage } from "@/lib/api";

type Source = {
  id: string;
  name: string;
  source_type: string;
  status: string;
  base_url: string;
};

type Tool = {
  id: string;
  name: string;
  status: string;
  action_tier: string;
};

export default function IntegrationsPage() {
  const [sources, setSources] = useState<Source[]>([]);
  const [tools, setTools] = useState<Record<string, Tool[]>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    tenantPage<Source>("/integrations/sources")
      .then(async (rows) => {
        setSources(rows);
        const pages = await Promise.all(
          rows.map((source) =>
            tenantPage<Tool>(`/integrations/sources/${source.id}/tools`).then((items) => [
              source.id,
              items,
            ] as const),
          ),
        );
        setTools(Object.fromEntries(pages));
      })
      .catch(() => setError("Could not load integration sources."));
  }, []);

  async function act(sourceId: string, action: "test" | "disable", toolId?: string) {
    const path =
      action === "test"
        ? `/integrations/sources/${sourceId}/test`
        : `/integrations/sources/${sourceId}/tools/${toolId}/disable`;
    await tenantApi(path, { method: "POST" });
    const items = await tenantPage<Tool>(`/integrations/sources/${sourceId}/tools`);
    setTools((current) => ({ ...current, [sourceId]: items }));
  }

  return (
    <main className="space-y-6">
      <PageHeader title="Integrations" description="Connected sources and the tools they expose." />
      <SettingsNav />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {sources.length === 0 ? (
        <p className="text-muted-foreground text-sm">No integration sources yet.</p>
      ) : (
        sources.map((source) => (
          <Card key={source.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-3">
                {source.name}
                <Badge variant="outline">{source.status}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-muted-foreground text-sm">
                {source.source_type} · {source.base_url || "No base URL"}
              </p>
              <button type="button" className="text-sm underline" onClick={() => void act(source.id, "test")}>
                Test connection
              </button>
              <ul className="space-y-2">
                {(tools[source.id] ?? []).map((tool) => (
                  <li key={tool.id} className="flex items-center justify-between gap-3 text-sm">
                    <span>
                      {tool.name} · {tool.action_tier}
                    </span>
                    <button type="button" className="underline" onClick={() => void act(source.id, "disable", tool.id)}>
                      {tool.status}
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))
      )}
    </main>
  );
}
