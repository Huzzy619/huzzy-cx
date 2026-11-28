"use client";

import { FlaskConical, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { createFromTemplate, TOOL_LABEL, type AgentTemplate } from "@/lib/activation";
import { ApiError, tenantApi } from "@/lib/api";
import { cn } from "@/lib/utils";

/** ACT-11: templates built from shipped tools; mock tools labelled (ACT-12). */
export function TemplateCatalogue({ highlight }: { highlight?: string }) {
  const router = useRouter();
  const [templates, setTemplates] = useState<AgentTemplate[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    tenantApi<AgentTemplate[]>("/agent-templates")
      .then(setTemplates)
      .catch(() => setLoadError(true));
  }, []);

  async function start(key: string) {
    setBusy(key);
    setError("");
    try {
      const created = await createFromTemplate(key);
      router.push(`/app/designer/voice-agents/${created.agent_id}?try=1`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the agent.");
      setBusy(null);
    }
  }

  if (loadError) {
    return (
      <p role="alert" className="text-critical text-sm">
        Couldn&rsquo;t load the templates. Refresh to try again.
      </p>
    );
  }
  if (!templates) return <Skeleton className="h-64 w-full rounded-xl" />;

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="text-critical text-sm">
          {error}
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-cy="template-catalogue">
        {templates.map((template) => (
          <article
            key={template.key}
            data-cy={`template-${template.key}`}
            className={cn(
              "bg-card flex flex-col gap-3 rounded-xl border p-4",
              highlight === template.key && "border-brand/60 ring-brand/30 ring-2",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold">{template.name}</h3>
              {highlight === template.key ? <Badge variant="outline">Recommended</Badge> : null}
            </div>
            <p className="text-muted-foreground text-sm">{template.summary}</p>
            <div className="flex flex-wrap gap-1.5">
              {template.tools.map((tool) => (
                <Badge key={tool} variant="secondary">
                  {TOOL_LABEL[tool] ?? tool}
                </Badge>
              ))}
              {template.mock_tools.map((tool) => (
                <Badge key={tool} variant="outline" data-cy="mock-tool-badge" className="border-degraded/40 bg-degraded-bg text-degraded">
                  <FlaskConical aria-hidden /> {TOOL_LABEL[tool] ?? tool} · Mock data
                </Badge>
              ))}
            </div>
            <ul className="text-muted-foreground space-y-1 text-xs">
              <li>
                <span className="text-foreground font-medium">Escalation:</span> {template.escalation}
              </li>
              <li>
                <span className="text-foreground font-medium">Starter tests:</span> {template.starter_suite_size} scenarios
              </li>
              {template.connect_later.map((item) => (
                <li key={item} className="flex items-start gap-1">
                  <ShieldAlert size={12} className="mt-0.5 shrink-0" aria-hidden /> Connect later: {item}
                </li>
              ))}
              {template.mock_tools_unavailable.length ? (
                <li>Mock bank not connected here, so its lookup is left out.</li>
              ) : null}
            </ul>
            <Button
              className="mt-auto"
              variant={highlight === template.key ? "brand" : "outline"}
              data-cy={`template-use-${template.key}`}
              disabled={busy !== null}
              onClick={() => void start(template.key)}
            >
              {busy === template.key ? "Creating…" : "Use this template"}
            </Button>
          </article>
        ))}
      </div>
    </div>
  );
}
