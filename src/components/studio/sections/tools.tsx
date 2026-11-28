"use client";

import Link from "next/link";
import { FormSection } from "@/components/console/form-section";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { APPROVED_TOOLS } from "@/components/studio/config-model";
import { Field, toggleList, type SectionProps } from "@/components/studio/sections/shared";

export function ToolsSection({ value, patch, data, lint }: SectionProps & { lint?: React.ReactNode }) {
  return (
      <FormSection id="sec-tools" title="Tools" description="Approved tools and routing for handoffs.">
      {lint}
        <div className="grid gap-2 sm:grid-cols-2">
          {APPROVED_TOOLS.map((tool) => (
            <label key={tool} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={value.tools.includes(tool)}
                onChange={(event) =>
                  patch({ tools: toggleList(value.tools, tool, event.target.checked) })
                }
              />
              <span className="font-mono text-xs">{tool}</span>
            </label>
          ))}
        </div>
        {data.integrationTools.length > 0 ? (
          <div className="space-y-2">
            <p className="text-muted-foreground text-xs">Integration tools</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {data.integrationTools.map((tool) => (
                <label key={tool.name} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={value.integration_tools.includes(tool.name)}
                    onChange={(event) =>
                      patch({
                        integration_tools: toggleList(
                          value.integration_tools,
                          tool.name,
                          event.target.checked,
                        ),
                      })
                    }
                  />
                  <span className="min-w-0">
                    <span className="font-mono text-xs">{tool.name}</span>
                    <span className="text-muted-foreground mt-0.5 flex flex-wrap gap-1.5 text-2xs">
                      <span>{tool.action_tier || "read"}</span>
                      {tool.requires_idv ? <span>ID&amp;V</span> : null}
                      {tool.action_tier === "high_risk" && tool.hra_code ? (
                        <span className="font-mono">{tool.hra_code}</span>
                      ) : null}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        ) : null}
        <div className="space-y-2">
          <p className="text-muted-foreground text-xs">Approved knowledge sources</p>
          {data.knowledgeConfigured === false ? (
            <p className="text-muted-foreground text-xs">
              Search is not configured yet. You can still scope sources; retrieval stays empty until
              Milvus and embeddings are set. Manage documents in{" "}
              <Link href="/app/settings/integrations?tab=knowledge" className="underline">
                Settings → Integrations
              </Link>
              .
            </p>
          ) : null}
          {data.knowledgeSources.length === 0 ? (
            <p className="text-muted-foreground text-xs">
              No knowledge sources yet.{" "}
              <Link href="/app/settings/integrations?tab=knowledge" className="underline">
                Create one in Integrations
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {data.knowledgeSources.map((source) => (
                <label key={source.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={value.knowledge_source_ids.includes(source.id)}
                    onChange={(event) =>
                      patch({
                        knowledge_source_ids: toggleList(
                          value.knowledge_source_ids,
                          source.id,
                          event.target.checked,
                        ),
                      })
                    }
                  />
                  <span>
                    {source.name}
                    <span className="text-muted-foreground ml-1 text-xs">
                      ({source.indexed_count}/{source.document_count})
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
        <Field label="Default handoff queue">
          <Select
            value={value.default_queue_id || "__none__"}
            onValueChange={(next) =>
              patch({ default_queue_id: next === "__none__" ? null : next })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="None" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">None</SelectItem>
              {data.queues.map((queue) => (
                <SelectItem key={queue.id} value={queue.id}>
                  {queue.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FormSection>
  );
}
