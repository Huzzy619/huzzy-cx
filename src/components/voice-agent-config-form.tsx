"use client";

import { useEffect, useState } from "react";

import { FormSection } from "@/components/console/form-section";
import { SectionRailLayout } from "@/components/console/section-rail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { tenantApi, tenantPage } from "@/lib/api";
import { Bot, Mic, Settings2, Sparkles, Wrench, Layers } from "lucide-react";
import Link from "next/link";

export const APPROVED_TOOLS = [
  "search_approved_knowledge",
  "verify_caller_identity",
  "get_transaction_status",
  "get_support_case",
  "request_human_handoff",
  "end_interaction",
  "transfer_to_subagent",
] as const;

export type SubAgentForm = {
  name: string;
  system_prompt: string;
  tools: string[];
  knowledge_source_ids: string[];
};

export type PipelineLayerForm = {
  provider: string;
  model: string;
  voice?: string;
  custom_endpoint_id: string;
};

export type VoiceAgentConfigFormState = {
  greeting: string;
  language: string;
  temperature: number;
  mode: "voice" | "text" | "both";
  system_prompt: string;
  tools: string[];
  integration_tools: string[];
  knowledge_source_ids: string[];
  sub_agents: SubAgentForm[];
  default_queue_id: string | null;
  max_call_seconds: number;
  recording_required: boolean;
  simulation_recording: boolean;
  recording_disclosure: string;
  read_recording_disclosure: boolean;
  /** Empty provider = use platform defaults for that layer. */
  pipeline: {
    llm: PipelineLayerForm;
    stt: PipelineLayerForm;
    tts: PipelineLayerForm;
  };
  welcome_config: { message: string; user_speak_first: boolean };
  transcription_config: {
    background_noise_denoising: boolean;
    speaker_diarization: boolean;
  };
  speech_config: {
    responsiveness: number;
    interruption_sensitivity: number;
    silence_reminder_interval: number;
    ambient_sound: string | null;
  };
  call_config: {
    voice_mail_detection: boolean;
    end_call_after_silence: number | null;
    ringing_duration: number | null;
    media_encryption: string;
  };
  escalation_config: {
    enable_escalation: boolean;
    trigger_conditions: {
      customer_asks_for_human: boolean;
      anger_or_frustration_detected: boolean;
      query_is_beyond_agent_scope: boolean;
      payment_dispute_raised: boolean;
      legal_compliance_topic: boolean;
    };
    call_transfer_number: string;
    handoff_message: string;
    email_addresses: string;
  };
  call_security_config: {
    sensitive_data_masking: boolean;
    post_call_data_extraction: boolean;
  };
};

/** Tenant identity/goals only — platform appends TTS/tool/guardrail sections at runtime. */
export const DEFAULT_SYSTEM_PROMPT_TEMPLATE =
  "You are a helpful contact-centre voice assistant for our organisation.\n\n" +
  "# Goal\n\n" +
  "Help callers resolve their requests efficiently and correctly.\n" +
  "- Learn what they need in one or two clarifying questions.\n" +
  "- Use available tools and approved knowledge before guessing.\n" +
  "- Escalate to a human when asked, or when the request is beyond your tools and knowledge.\n";

const EMPTY_LAYER: PipelineLayerForm = {
  provider: "",
  model: "",
  voice: "",
  custom_endpoint_id: "",
};

export const DEFAULT_FORM_STATE: VoiceAgentConfigFormState = {
  greeting: "Hello, thanks for calling. How can I help you today?",
  language: "en-NG",
  temperature: 0.2,
  mode: "both",
  system_prompt: DEFAULT_SYSTEM_PROMPT_TEMPLATE,
  tools: ["request_human_handoff", "end_interaction", "search_approved_knowledge"],
  integration_tools: [],
  knowledge_source_ids: [],
  sub_agents: [],
  default_queue_id: null,
  max_call_seconds: 600,
  recording_required: false,
  simulation_recording: false,
  recording_disclosure: "",
  read_recording_disclosure: false,
  pipeline: {
    llm: { ...EMPTY_LAYER },
    stt: { ...EMPTY_LAYER },
    tts: { ...EMPTY_LAYER, voice: "" },
  },
  welcome_config: { message: "", user_speak_first: true },
  transcription_config: {
    background_noise_denoising: false,
    speaker_diarization: false,
  },
  speech_config: {
    responsiveness: 5,
    interruption_sensitivity: 5,
    silence_reminder_interval: 5,
    ambient_sound: null,
  },
  call_config: {
    voice_mail_detection: false,
    end_call_after_silence: null,
    ringing_duration: null,
    media_encryption: "",
  },
  escalation_config: {
    enable_escalation: false,
    trigger_conditions: {
      customer_asks_for_human: true,
      anger_or_frustration_detected: false,
      query_is_beyond_agent_scope: true,
      payment_dispute_raised: false,
      legal_compliance_topic: false,
    },
    call_transfer_number: "",
    handoff_message: "",
    email_addresses: "",
  },
  call_security_config: {
    sensitive_data_masking: false,
    post_call_data_extraction: false,
  },
};

type CatalogModel = { id: string; label?: string; inference_id?: string | null };
type CatalogVoice = { id: string; label?: string };
type CatalogProvider = {
  label?: string;
  default?: string | null;
  default_model?: string | null;
  default_voice?: string | null;
  requires_endpoint?: boolean;
  models?: CatalogModel[];
  voices?: CatalogVoice[];
};
export type ProviderCatalog = {
  defaults: {
    llm: { provider: string; model: string };
    stt: { provider: string; model: string };
    tts: { provider: string; model: string; voice: string };
  };
  llm: Record<string, CatalogProvider>;
  stt: Record<string, CatalogProvider>;
  tts: Record<string, CatalogProvider>;
  ambient: { id: string; label: string; clip?: string }[];
  custom_endpoints: { id: string; kind: string }[];
};

function layerFromApi(raw: Record<string, unknown> | null | undefined): PipelineLayerForm {
  if (!raw || typeof raw !== "object") return { ...EMPTY_LAYER };
  return {
    provider: String(raw.provider ?? ""),
    model: String(raw.model ?? ""),
    voice: String(raw.voice ?? ""),
    custom_endpoint_id: String(raw.custom_endpoint_id ?? ""),
  };
}

function layerToApi(
  layer: PipelineLayerForm,
  options: { withVoice?: boolean } = {},
): Record<string, unknown> | null {
  if (!layer.provider) return null;
  const payload: Record<string, unknown> = {
    provider: layer.provider,
    model: layer.model.trim() || null,
    custom_endpoint_id: layer.custom_endpoint_id.trim() || null,
  };
  if (options.withVoice) {
    payload.voice = layer.voice?.trim() || null;
  }
  return payload;
}

/** Mirrors the platform's rule: nothing is recorded unless the agent asks. */
function recordingSummary(value: {
  recording_required: boolean;
  recording_disclosure: string;
  read_recording_disclosure: boolean;
  simulation_recording: boolean;
}) {
  const discloses = value.read_recording_disclosure && value.recording_disclosure.trim() !== "";
  const calls = value.recording_required || discloses;
  if (calls) return "Calls are recorded.";
  if (value.read_recording_disclosure) return "Calls are not recorded: add the disclosure text to read.";
  return value.simulation_recording ? "Only test calls are recorded." : "Calls are not recorded.";
}

export function configFromApi(raw: Record<string, unknown> | null | undefined): VoiceAgentConfigFormState {
  const base = structuredClone(DEFAULT_FORM_STATE);
  if (!raw || typeof raw !== "object") return base;
  const speech = (raw.speech_config as Record<string, unknown>) || {};
  const welcome = (raw.welcome_config as Record<string, unknown>) || {};
  const transcription = (raw.transcription_config as Record<string, unknown>) || {};
  const call = (raw.call_config as Record<string, unknown>) || {};
  const escalation = (raw.escalation_config as Record<string, unknown>) || {};
  const triggers = (escalation.trigger_conditions as Record<string, unknown>) || {};
  const security = (raw.call_security_config as Record<string, unknown>) || {};
  const pipeline = (raw.pipeline as Record<string, unknown>) || {};
  const mode = String(raw.mode || base.mode).toLowerCase();
  return {
    ...base,
    greeting: String(raw.greeting ?? base.greeting),
    language: String(raw.language ?? base.language),
    temperature: Number(raw.temperature ?? base.temperature),
    mode: mode === "voice" || mode === "text" || mode === "both" ? mode : "both",
    system_prompt: String(raw.system_prompt ?? base.system_prompt),
    tools: Array.isArray(raw.tools) ? raw.tools.map(String) : base.tools,
    integration_tools: Array.isArray(raw.integration_tools)
      ? raw.integration_tools.map(String)
      : [],
    knowledge_source_ids: Array.isArray(raw.knowledge_source_ids)
      ? raw.knowledge_source_ids.map(String)
      : [],
    sub_agents: Array.isArray(raw.sub_agents)
      ? raw.sub_agents.map((row) => {
          const item = (row || {}) as Record<string, unknown>;
          return {
            name: String(item.name || ""),
            system_prompt: String(item.system_prompt || ""),
            tools: Array.isArray(item.tools) ? item.tools.map(String) : [],
            knowledge_source_ids: Array.isArray(item.knowledge_source_ids)
              ? item.knowledge_source_ids.map(String)
              : [],
          };
        })
      : [],
    default_queue_id: raw.default_queue_id ? String(raw.default_queue_id) : null,
    max_call_seconds: Number(raw.max_call_seconds ?? base.max_call_seconds),
    recording_required: Boolean(raw.recording_required),
    simulation_recording: Boolean(raw.simulation_recording),
    recording_disclosure: String(raw.recording_disclosure ?? ""),
    read_recording_disclosure: Boolean(raw.read_recording_disclosure),
    pipeline: {
      llm: layerFromApi(pipeline.llm as Record<string, unknown> | undefined),
      stt: layerFromApi(pipeline.stt as Record<string, unknown> | undefined),
      tts: layerFromApi(pipeline.tts as Record<string, unknown> | undefined),
    },
    welcome_config: {
      message: String(welcome.message ?? ""),
      user_speak_first: welcome.user_speak_first !== false,
    },
    transcription_config: {
      background_noise_denoising: Boolean(transcription.background_noise_denoising),
      speaker_diarization: Boolean(transcription.speaker_diarization),
    },
    speech_config: {
      responsiveness: Number(speech.responsiveness ?? 5),
      interruption_sensitivity: Number(speech.interruption_sensitivity ?? 5),
      silence_reminder_interval: Number(speech.silence_reminder_interval ?? 5),
      ambient_sound: speech.ambient_sound ? String(speech.ambient_sound) : null,
    },
    call_config: {
      voice_mail_detection: Boolean(call.voice_mail_detection),
      end_call_after_silence:
        call.end_call_after_silence == null ? null : Number(call.end_call_after_silence),
      ringing_duration: call.ringing_duration == null ? null : Number(call.ringing_duration),
      media_encryption: String(call.media_encryption ?? ""),
    },
    escalation_config: {
      enable_escalation: Boolean(escalation.enable_escalation),
      trigger_conditions: {
        customer_asks_for_human: triggers.customer_asks_for_human !== false,
        anger_or_frustration_detected: Boolean(triggers.anger_or_frustration_detected),
        query_is_beyond_agent_scope: triggers.query_is_beyond_agent_scope !== false,
        payment_dispute_raised: Boolean(triggers.payment_dispute_raised),
        legal_compliance_topic: Boolean(triggers.legal_compliance_topic),
      },
      call_transfer_number: String(escalation.call_transfer_number ?? ""),
      handoff_message: String(escalation.handoff_message ?? ""),
      email_addresses: Array.isArray(escalation.email_addresses)
        ? escalation.email_addresses.map(String).join(", ")
        : String(escalation.email_addresses ?? ""),
    },
    call_security_config: {
      sensitive_data_masking: Boolean(security.sensitive_data_masking),
      post_call_data_extraction: Boolean(security.post_call_data_extraction),
    },
  };
}

export function configToApi(form: VoiceAgentConfigFormState): Record<string, unknown> {
  const emails = form.escalation_config.email_addresses
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const llm = layerToApi(form.pipeline.llm);
  const stt = layerToApi(form.pipeline.stt);
  const tts = layerToApi(form.pipeline.tts, { withVoice: true });
  return {
    greeting: form.greeting,
    language: form.language,
    model: "",
    temperature: form.temperature,
    voice: form.pipeline.tts.voice?.trim() || null,
    mode: form.mode,
    system_prompt: form.system_prompt,
    tools: form.tools,
    integration_tools: form.integration_tools,
    knowledge_source_ids: form.knowledge_source_ids.filter(Boolean),
    sub_agents: form.sub_agents
      .filter((row) => row.name.trim())
      .map((row) => ({
        ...row,
        knowledge_source_ids: row.knowledge_source_ids.filter(Boolean),
      })),
    default_queue_id: form.default_queue_id || null,
    max_call_seconds: form.max_call_seconds,
    recording_required: form.recording_required,
    simulation_recording: form.simulation_recording,
    recording_disclosure: form.recording_disclosure.trim() || null,
    read_recording_disclosure: form.read_recording_disclosure,
    pipeline:
      llm || stt || tts
        ? {
            llm,
            stt,
            tts,
          }
        : null,
    welcome_config: {
      message: form.welcome_config.message.trim() || null,
      user_speak_first: form.welcome_config.user_speak_first,
    },
    transcription_config: {
      stt_model: null,
      tts_model: null,
      background_noise_denoising: form.transcription_config.background_noise_denoising,
      speaker_diarization: form.transcription_config.speaker_diarization,
    },
    speech_config: {
      responsiveness: form.speech_config.responsiveness,
      interruption_sensitivity: form.speech_config.interruption_sensitivity,
      silence_reminder_interval: form.speech_config.silence_reminder_interval,
      ambient_sound: form.speech_config.ambient_sound || null,
    },
    call_config: {
      voice_mail_detection: form.call_config.voice_mail_detection,
      end_call_after_silence: form.call_config.end_call_after_silence,
      ringing_duration: form.call_config.ringing_duration,
      media_encryption: form.call_config.media_encryption.trim() || null,
    },
    escalation_config: {
      enable_escalation: form.escalation_config.enable_escalation,
      trigger_conditions: form.escalation_config.trigger_conditions,
      call_transfer_number: form.escalation_config.call_transfer_number.trim() || null,
      handoff_message: form.escalation_config.handoff_message.trim() || null,
      email_addresses: emails,
    },
    call_security_config: form.call_security_config,
  };
}

type Queue = { id: string; name: string };
type IntegrationTool = {
  id: string;
  name: string;
  status: string;
  action_tier?: string;
  requires_idv?: boolean;
  hra_code?: string;
};
type Source = { id: string; name: string };

type Props = {
  value: VoiceAgentConfigFormState;
  onChange: (next: VoiceAgentConfigFormState) => void;
  contactCentreId?: string | null;
  refineInstruction: string;
  onRefineInstructionChange: (value: string) => void;
  onImprovePrompt: () => void;
  busy?: boolean;
};

function Field({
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

function toggleList(list: string[], value: string, on: boolean) {
  if (on) return list.includes(value) ? list : [...list, value];
  return list.filter((item) => item !== value);
}

function PipelineLayerFields({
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
        <p className="text-muted-foreground text-[11px]">
          Using platform default for {layer}.
        </p>
      ) : null}
    </div>
  );
}

export function VoiceAgentConfigForm({
  value,
  onChange,
  contactCentreId,
  refineInstruction,
  onRefineInstructionChange,
  onImprovePrompt,
  busy,
}: Props) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [catalog, setCatalog] = useState<ProviderCatalog | null>(null);
  const [queues, setQueues] = useState<Queue[]>([]);
  const [integrationTools, setIntegrationTools] = useState<IntegrationTool[]>([]);
  const [knowledgeSources, setKnowledgeSources] = useState<
    { id: string; name: string; document_count: number; indexed_count: number }[]
  >([]);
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
    tenantPage<{
      id: string;
      name: string;
      document_count: number;
      indexed_count: number;
    }>("/integrations/knowledge/sources")
      .then(setKnowledgeSources)
      .catch(() => setKnowledgeSources([]));
  }, []);

  function patch(partial: Partial<VoiceAgentConfigFormState>) {
    onChange({ ...value, ...partial });
  }

  const railSections = [
    { id: "sec-core", label: "Core", icon: Sparkles },
    { id: "sec-tools", label: "Tools", icon: Wrench },
    { id: "sec-recording", label: "Recording", icon: Mic },
    { id: "sec-speech", label: "Speech", icon: Bot },
    { id: "sec-subagents", label: "Sub-agents", icon: Layers },
    { id: "sec-advanced", label: "Advanced", icon: Settings2 },
  ];

  return (
    <SectionRailLayout sections={railSections}>
      <FormSection id="sec-core" title="Core" description="Greeting, prompt, language, and call limits.">
        <Field label="Greeting">
          <Input
            value={value.greeting}
            onChange={(event) => patch({ greeting: event.target.value })}
          />
        </Field>
        <Field label="System prompt">
          <Textarea
            rows={8}
            value={value.system_prompt}
            onChange={(event) => patch({ system_prompt: event.target.value })}
            placeholder={
              "You are …\n\n# Goal\n\nHelp callers …"
            }
          />
          <p className="text-muted-foreground text-xs">
            Write identity and goals only (start with &quot;You are…&quot;, include a{" "}
            <code className="text-xs"># Goal</code> section). The platform always adds
            voice output rules, tool guidance, and guardrails at runtime — you do not
            need to paste those.
          </p>
        </Field>
        <div className="space-y-2 rounded-md border p-3">
          <p className="text-sm font-medium">Improve prompt…</p>
          <Textarea
            rows={2}
            value={refineInstruction}
            onChange={(event) => onRefineInstructionChange(event.target.value)}
            placeholder="e.g. Make it shorter and always offer a human handoff for payments"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busy || !refineInstruction.trim()}
              onClick={onImprovePrompt}
            >
              Apply suggestion into editor
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              type="button"
              onClick={() => patch({ system_prompt: DEFAULT_SYSTEM_PROMPT_TEMPLATE })}
            >
              Reset to template
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">
            Draft-only — never auto-publishes. Suggestions keep identity/goals and leave
            platform TTS/tool/guardrail sections to the runtime.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Mode">
            <select
              className="h-9 w-full rounded-md border px-3 text-sm"
              value={value.mode}
              onChange={(event) =>
                patch({ mode: event.target.value as VoiceAgentConfigFormState["mode"] })
              }
            >
              <option value="voice">Voice</option>
              <option value="text">Text</option>
              <option value="both">Both</option>
            </select>
          </Field>
          <Field label="Language">
            <Input
              value={value.language}
              onChange={(event) => patch({ language: event.target.value })}
            />
          </Field>
          <Field label="Max call seconds">
            <Input
              type="number"
              min={30}
              max={3600}
              value={value.max_call_seconds}
              onChange={(event) => patch({ max_call_seconds: Number(event.target.value) })}
            />
          </Field>
        </div>
        <p className="text-muted-foreground text-xs">
          Speech models and voices use platform defaults. Open Advanced to override LLM, STT, or TTS.
        </p>
      </FormSection>

      <FormSection id="sec-tools" title="Tools" description="Approved tools and routing for handoffs.">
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
        {integrationTools.length > 0 ? (
          <div className="space-y-2">
            <p className="text-muted-foreground text-xs">Integration tools</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {integrationTools.map((tool) => (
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
                    <span className="text-muted-foreground mt-0.5 flex flex-wrap gap-1.5 text-[11px]">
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
          {knowledgeConfigured === false ? (
            <p className="text-muted-foreground text-xs">
              Search is not configured yet. You can still scope sources; retrieval stays empty until
              Milvus and embeddings are set. Manage documents in{" "}
              <Link href="/app/settings/integrations?tab=knowledge" className="underline">
                Settings → Integrations
              </Link>
              .
            </p>
          ) : null}
          {knowledgeSources.length === 0 ? (
            <p className="text-muted-foreground text-xs">
              No knowledge sources yet.{" "}
              <Link href="/app/settings/integrations?tab=knowledge" className="underline">
                Create one in Integrations
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {knowledgeSources.map((source) => (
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
              {queues.map((queue) => (
                <SelectItem key={queue.id} value={queue.id}>
                  {queue.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FormSection>

      <FormSection id="sec-recording" title="Recording" description="Disclosure and recording policy.">
        <p className="text-sm text-muted-foreground" data-cy="recording-state" aria-live="polite">
          {recordingSummary(value)}
        </p>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="recording_required">Record every call from the start</Label>
          <Switch
            id="recording_required"
            checked={value.recording_required}
            onCheckedChange={(checked) => patch({ recording_required: checked })}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="simulation_recording">Record simulation / test calls</Label>
          <Switch
            id="simulation_recording"
            checked={value.simulation_recording}
            onCheckedChange={(checked) => patch({ simulation_recording: checked })}
          />
        </div>
        <Field label="Recording disclosure">
          <Textarea
            rows={2}
            value={value.recording_disclosure}
            onChange={(event) => patch({ recording_disclosure: event.target.value })}
            placeholder="This call may be recorded for quality and training."
          />
        </Field>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="read_recording_disclosure">Read the disclosure to callers and record</Label>
          <Switch
            id="read_recording_disclosure"
            checked={value.read_recording_disclosure}
            onCheckedChange={(checked) => patch({ read_recording_disclosure: checked })}
          />
        </div>
      </FormSection>

      <FormSection
        id="sec-speech"
        title="Transcription & speech"
        description="Turn-taking, ambience, and transcription behaviour."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Ambient sound">
            <select
              className="h-9 w-full rounded-md border px-3 text-sm"
              value={value.speech_config.ambient_sound || ""}
              onChange={(event) =>
                patch({
                  speech_config: {
                    ...value.speech_config,
                    ambient_sound: event.target.value || null,
                  },
                })
              }
            >
              <option value="">None</option>
              {(catalog?.ambient || []).map((row) => (
                <option key={row.id} value={row.id}>
                  {row.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Silence reminder (seconds)">
            <Input
              type="number"
              min={3}
              max={10}
              value={value.speech_config.silence_reminder_interval}
              onChange={(event) =>
                patch({
                  speech_config: {
                    ...value.speech_config,
                    silence_reminder_interval: Number(event.target.value),
                  },
                })
              }
            />
          </Field>
          <Field label="Responsiveness (0–10)">
            <Input
              type="number"
              min={0}
              max={10}
              value={value.speech_config.responsiveness}
              onChange={(event) =>
                patch({
                  speech_config: {
                    ...value.speech_config,
                    responsiveness: Number(event.target.value),
                  },
                })
              }
            />
          </Field>
          <Field label="Interruption sensitivity (0–10)">
            <Input
              type="number"
              min={0}
              max={10}
              value={value.speech_config.interruption_sensitivity}
              onChange={(event) =>
                patch({
                  speech_config: {
                    ...value.speech_config,
                    interruption_sensitivity: Number(event.target.value),
                  },
                })
              }
            />
          </Field>
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label>Background noise denoising</Label>
          <Switch
            checked={value.transcription_config.background_noise_denoising}
            onCheckedChange={(checked) =>
              patch({
                transcription_config: {
                  ...value.transcription_config,
                  background_noise_denoising: checked,
                },
              })
            }
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label>Speaker diarization</Label>
          <Switch
            checked={value.transcription_config.speaker_diarization}
            onCheckedChange={(checked) =>
              patch({
                transcription_config: {
                  ...value.transcription_config,
                  speaker_diarization: checked,
                },
              })
            }
          />
        </div>
      </FormSection>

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
              {knowledgeSources.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-muted-foreground text-xs">Knowledge sources</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {knowledgeSources.map((source) => (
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

      <FormSection
        id="sec-advanced"
        title="Advanced"
        description="LLM / STT / TTS overrides, security, and less-common call behaviour."
        actions={
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setAdvancedOpen((open) => !open)}
          >
            {advancedOpen ? "Hide" : "Show"}
          </Button>
        }
      >
        {advancedOpen ? (
          <div className="space-y-4 pt-2">
            <div className="space-y-3 rounded-md border p-3">
              <p className="text-sm font-medium">Pipeline overrides</p>
              <p className="text-muted-foreground text-xs">
                Leave a layer on &quot;Platform default&quot; to use curated defaults. Partial
                overrides fall back for unset layers.
              </p>
              <PipelineLayerFields
                label="LLM"
                layer="llm"
                value={value.pipeline.llm}
                providers={catalog?.llm}
                customEndpoints={(catalog?.custom_endpoints || []).filter(
                  (row) => row.kind === "llm" || row.kind === "custom",
                )}
                onChange={(next) =>
                  patch({ pipeline: { ...value.pipeline, llm: next } })
                }
              />
              <PipelineLayerFields
                label="Speech-to-text"
                layer="stt"
                value={value.pipeline.stt}
                providers={catalog?.stt}
                customEndpoints={(catalog?.custom_endpoints || []).filter(
                  (row) => row.kind === "stt" || row.kind === "custom",
                )}
                onChange={(next) =>
                  patch({ pipeline: { ...value.pipeline, stt: next } })
                }
              />
              <PipelineLayerFields
                label="Text-to-speech"
                layer="tts"
                value={value.pipeline.tts}
                providers={catalog?.tts}
                customEndpoints={(catalog?.custom_endpoints || []).filter(
                  (row) => row.kind === "tts" || row.kind === "custom",
                )}
                showVoice
                onChange={(next) =>
                  patch({ pipeline: { ...value.pipeline, tts: next } })
                }
              />
              <Field label="Temperature">
                <Input
                  type="number"
                  min={0}
                  max={2}
                  step={0.1}
                  value={value.temperature}
                  onChange={(event) =>
                    patch({ temperature: Number(event.target.value) })
                  }
                />
              </Field>
            </div>
            <Field label="Welcome message">
              <Textarea
                rows={2}
                value={value.welcome_config.message}
                onChange={(event) =>
                  patch({
                    welcome_config: {
                      ...value.welcome_config,
                      message: event.target.value,
                    },
                  })
                }
              />
            </Field>
            <div className="flex items-center justify-between gap-3">
              <Label>User speaks first</Label>
              <Switch
                checked={value.welcome_config.user_speak_first}
                onCheckedChange={(checked) =>
                  patch({
                    welcome_config: {
                      ...value.welcome_config,
                      user_speak_first: checked,
                    },
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label>Enable escalation</Label>
              <Switch
                checked={value.escalation_config.enable_escalation}
                onCheckedChange={(checked) =>
                  patch({
                    escalation_config: {
                      ...value.escalation_config,
                      enable_escalation: checked,
                    },
                  })
                }
              />
            </div>
            <Field label="Handoff message">
              <Textarea
                rows={2}
                value={value.escalation_config.handoff_message}
                onChange={(event) =>
                  patch({
                    escalation_config: {
                      ...value.escalation_config,
                      handoff_message: event.target.value,
                    },
                  })
                }
              />
            </Field>
            <Field label="Transfer number">
              <Input
                value={value.escalation_config.call_transfer_number}
                onChange={(event) =>
                  patch({
                    escalation_config: {
                      ...value.escalation_config,
                      call_transfer_number: event.target.value,
                    },
                  })
                }
              />
            </Field>
            <Field label="Escalation emails (comma-separated)">
              <Input
                value={value.escalation_config.email_addresses}
                onChange={(event) =>
                  patch({
                    escalation_config: {
                      ...value.escalation_config,
                      email_addresses: event.target.value,
                    },
                  })
                }
              />
            </Field>
            <div className="flex items-center justify-between gap-3">
              <Label>Sensitive data masking</Label>
              <Switch
                checked={value.call_security_config.sensitive_data_masking}
                onCheckedChange={(checked) =>
                  patch({
                    call_security_config: {
                      ...value.call_security_config,
                      sensitive_data_masking: checked,
                    },
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label>Post-call data extraction</Label>
              <Switch
                checked={value.call_security_config.post_call_data_extraction}
                onCheckedChange={(checked) =>
                  patch({
                    call_security_config: {
                      ...value.call_security_config,
                      post_call_data_extraction: checked,
                    },
                  })
                }
              />
            </div>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            Expand to override speech models/voices or edit call security.
          </p>
        )}
      </FormSection>
    </SectionRailLayout>
  );
}
