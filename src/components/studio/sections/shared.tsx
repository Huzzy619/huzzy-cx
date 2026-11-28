"use client";

import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { tenantApi, tenantPage } from "@/lib/api";
import type {
  CatalogProvider,
  PipelineLayerForm,
  ProviderCatalog,
  VoiceAgentConfigFormState,
} from "@/components/studio/config-model";

export type Queue = { id: string; name: string };
export type IntegrationTool = {
  id: string;
  name: string;
  status: string;
  action_tier?: string;
  requires_idv?: boolean;
  hra_code?: string;
};
type Source = { id: string; name: string };
export type KnowledgeSource = {
  id: string;
  name: string;
  document_count: number;
  indexed_count: number;
};

/** What every section gets: the form, a patcher and the shared lookups. */
export type SectionProps = {
  value: VoiceAgentConfigFormState;
  patch: (partial: Partial<VoiceAgentConfigFormState>) => void;
  data: StudioData;
};

export type StudioData = {
  catalog: ProviderCatalog | null;
  queues: Queue[];
  integrationTools: IntegrationTool[];
  knowledgeSources: KnowledgeSource[];
  knowledgeConfigured: boolean | null;
};

/** Lookups the sections share (catalog, queues, tools, knowledge). */
export function useStudioData(contactCentreId?: string | null): StudioData {
  const [catalog, setCatalog] = useState<ProviderCatalog | null>(null);
  const [queues, setQueues] = useState<Queue[]>([]);
  const [integrationTools, setIntegrationTools] = useState<IntegrationTool[]>([]);
  const [knowledgeSources, setKnowledgeSources] = useState<KnowledgeSource[]>([]);
  const [knowledgeConfigured, setKnowledgeConfigured] = useState<boolean | null>(null);
  useEffect(() => {
    tenantApi<ProviderCatalog>("/voice-agents/provider-catalog")
      .then(setCatalog)
      .catch(() => setCatalog(null));
  }, []);

  useEffect(() => {
    if (!contactCentreId) {
      setQueues([]);
      return;
    }
    tenantPage<Queue>(`/contact-centres/${contactCentreId}/queues`)
      .then(setQueues)
      .catch(() => setQueues([]));
  }, [contactCentreId]);

  useEffect(() => {
    tenantPage<Source>("/integrations/sources")
      .then(async (sources) => {
        const byName = new Map<string, IntegrationTool>();
        await Promise.all(
          sources.map(async (source) => {
            try {
              const tools = await tenantPage<IntegrationTool>(
                `/integrations/sources/${source.id}/tools`,
              );
              for (const tool of tools) {
                if (tool.status === "enabled" || tool.status === "ENABLED") {
                  byName.set(tool.name, tool);
                }
              }
            } catch {
              /* ignore per-source failures */
            }
          }),
        );
        setIntegrationTools(
          [...byName.values()].sort((a, b) => a.name.localeCompare(b.name)),
        );
      })
      .catch(() => setIntegrationTools([]));
  }, []);

  useEffect(() => {
    tenantApi<{ configured: boolean }>("/integrations/knowledge/status")
      .then((status) => setKnowledgeConfigured(status.configured))
      .catch(() => setKnowledgeConfigured(null));
    tenantPage<KnowledgeSource>("/integrations/knowledge/sources")
      .then(setKnowledgeSources)
      .catch(() => setKnowledgeSources([]));
  }, []);

  return { catalog, queues, integrationTools, knowledgeSources, knowledgeConfigured };
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

export function toggleList(list: string[], value: string, on: boolean) {
  if (on) return list.includes(value) ? list : [...list, value];
  return list.filter((item) => item !== value);
}

export function PipelineLayerFields({
  label,
  layer,
  value,
  providers,
  customEndpoints,
  showVoice,
  onChange,
}: {
  label: string;
  layer: "llm" | "stt" | "tts";
  value: PipelineLayerForm;
  providers?: Record<string, CatalogProvider>;
  customEndpoints: { id: string; kind: string }[];
  showVoice?: boolean;
  onChange: (next: PipelineLayerForm) => void;
}) {
  const providerEntry = value.provider ? providers?.[value.provider] : undefined;
  const models = providerEntry?.models || [];
  const voices = providerEntry?.voices || [];
  const needsEndpoint = Boolean(providerEntry?.requires_endpoint);

  return (
    <div className="space-y-2 border-t pt-3 first:border-t-0 first:pt-0">
      <p className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
        {label}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Provider">
          <select
            className="h-9 w-full rounded-md border px-3 text-sm"
            value={value.provider}
            onChange={(event) => {
              const provider = event.target.value;
              onChange({
                provider,
                model: "",
                voice: showVoice ? "" : value.voice,
                custom_endpoint_id: "",
              });
            }}
          >
            <option value="">Platform default</option>
            {Object.entries(providers || {}).map(([id, entry]) => (
              <option key={id} value={id}>
                {entry.label || id}
              </option>
            ))}
          </select>
        </Field>
        {needsEndpoint ? (
          <Field label="Custom endpoint">
            <select
              className="h-9 w-full rounded-md border px-3 text-sm"
              value={value.custom_endpoint_id}
              onChange={(event) =>
                onChange({ ...value, custom_endpoint_id: event.target.value })
              }
            >
              <option value="">Select endpoint…</option>
              {customEndpoints.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.id}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label="Model">
            <select
              className="h-9 w-full rounded-md border px-3 text-sm"
              value={value.model}
              disabled={!value.provider}
              onChange={(event) => onChange({ ...value, model: event.target.value })}
            >
              <option value="">Provider default</option>
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label || model.id}
                </option>
              ))}
            </select>
          </Field>
        )}
        {showVoice && !needsEndpoint ? (
          <Field label="Voice">
            <select
              className="h-9 w-full rounded-md border px-3 text-sm"
              value={value.voice || ""}
              disabled={!value.provider}
              onChange={(event) => onChange({ ...value, voice: event.target.value })}
            >
              <option value="">Provider default</option>
              {voices.map((voice) => (
                <option key={voice.id} value={voice.id}>
                  {voice.label || voice.id}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        {needsEndpoint ? (
          <Field label="Model override (optional)">
            <Input
              value={value.model}
              placeholder="Leave blank for endpoint default"
              onChange={(event) => onChange({ ...value, model: event.target.value })}
            />
          </Field>
        ) : null}
      </div>
      {!value.provider ? (
        <p className="text-muted-foreground text-2xs">
          Using platform default for {layer}.
        </p>
      ) : null}
    </div>
  );
}
