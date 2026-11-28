"use client";

import { FormSection } from "@/components/console/form-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, toggleList, type SectionProps } from "@/components/studio/sections/shared";

export function SubAgentsSection({ value, patch, data }: SectionProps) {
  return (
      <FormSection
        id="sec-subagents"
        title="Sub-agents"
        description="Specialist agents the primary assistant can transfer into."
        actions={
          <Button
            size="sm"
            variant="outline"
            type="button"
            onClick={() =>
              patch({
                sub_agents: [
                  ...value.sub_agents,
                  { name: "", system_prompt: "", tools: [], knowledge_source_ids: [] },
                ],
              })
            }
          >
            Add sub-agent
          </Button>
        }
      >
        {value.sub_agents.length === 0 ? (
          <p className="text-muted-foreground text-sm">No sub-agents configured.</p>
        ) : (
          value.sub_agents.map((row, index) => (
            <div key={`sub-${index}`} className="space-y-2 rounded-md border p-3">
              <div className="flex justify-between gap-2">
                <Field label="Name">
                  <Input
                    value={row.name}
                    onChange={(event) => {
                      const next = [...value.sub_agents];
                      next[index] = { ...row, name: event.target.value };
                      patch({ sub_agents: next });
                    }}
                  />
                </Field>
                <Button
                  size="sm"
                  variant="ghost"
                  type="button"
                  onClick={() =>
                    patch({ sub_agents: value.sub_agents.filter((_, i) => i !== index) })
                  }
                >
                  Remove
                </Button>
              </div>
              <Field label="System prompt">
                <Textarea
                  rows={3}
                  value={row.system_prompt}
                  onChange={(event) => {
                    const next = [...value.sub_agents];
                    next[index] = { ...row, system_prompt: event.target.value };
                    patch({ sub_agents: next });
                  }}
                />
              </Field>
              {data.knowledgeSources.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-muted-foreground text-xs">Knowledge sources</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {data.knowledgeSources.map((source) => (
                      <label key={source.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={row.knowledge_source_ids.includes(source.id)}
                          onChange={(event) => {
                            const next = [...value.sub_agents];
                            next[index] = {
                              ...row,
                              knowledge_source_ids: toggleList(
                                row.knowledge_source_ids,
                                source.id,
                                event.target.checked,
                              ),
                            };
                            patch({ sub_agents: next });
                          }}
                        />
                        <span>{source.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ))
        )}
      </FormSection>
  );
}
