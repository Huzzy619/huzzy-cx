"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { tenantPage } from "@/lib/api";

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

export type VoiceAgentConfigFormState = {
  greeting: string;
  language: string;
  model: string;
  temperature: number;
  voice: string;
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
  welcome_config: { message: string; user_speak_first: boolean };
  transcription_config: {
    stt_model: string;
    tts_model: string;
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

export const DEFAULT_FORM_STATE: VoiceAgentConfigFormState = {
  greeting: "Hello, thanks for calling. How can I help you today?",
  language: "en-NG",
  model: "gpt-4o-mini",
  temperature: 0.2,
  voice: "alloy",
  mode: "both",
  system_prompt:
    "You are a helpful contact-centre assistant. Escalate to a human when asked.",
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
  welcome_config: { message: "", user_speak_first: true },
  transcription_config: {
    stt_model: "",
    tts_model: "",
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

const AMBIENT = [
  { value: "", label: "None" },
  { value: "office", label: "Office" },
  { value: "city", label: "City" },
  { value: "hold", label: "Hold music" },
];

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
  const mode = String(raw.mode || base.mode).toLowerCase();
  return {
    ...base,
    greeting: String(raw.greeting ?? base.greeting),
    language: String(raw.language ?? base.language),
    model: String(raw.model ?? base.model),
    temperature: Number(raw.temperature ?? base.temperature),
    voice: String(raw.voice ?? base.voice ?? ""),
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
    welcome_config: {
      message: String(welcome.message ?? ""),
      user_speak_first: welcome.user_speak_first !== false,
    },
    transcription_config: {
      stt_model: String(transcription.stt_model ?? ""),
      tts_model: String(transcription.tts_model ?? ""),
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
  return {
    greeting: form.greeting,
    language: form.language,
    model: form.model,
    temperature: form.temperature,
    voice: form.voice || null,
    mode: form.mode,
    system_prompt: form.system_prompt,
    tools: form.tools,
    integration_tools: form.integration_tools,
    knowledge_source_ids: form.knowledge_source_ids.filter(Boolean),
    sub_agents: form.sub_agents.filter((row) => row.name.trim()),
    default_queue_id: form.default_queue_id || null,
    max_call_seconds: form.max_call_seconds,
    recording_required: form.recording_required,
    simulation_recording: form.simulation_recording,
    recording_disclosure: form.recording_disclosure.trim() || null,
    read_recording_disclosure: form.read_recording_disclosure,
    welcome_config: {
      message: form.welcome_config.message.trim() || null,
      user_speak_first: form.welcome_config.user_speak_first,
    },
    transcription_config: {
      stt_model: form.transcription_config.stt_model.trim() || null,
      tts_model: form.transcription_config.tts_model.trim() || null,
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
type IntegrationTool = { id: string; name: string; status: string };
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
  const [queues, setQueues] = useState<Queue[]>([]);
  const [integrationTools, setIntegrationTools] = useState<string[]>([]);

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
        const names = new Set<string>();
        await Promise.all(
          sources.map(async (source) => {
            try {
              const tools = await tenantPage<IntegrationTool>(
                `/integrations/sources/${source.id}/tools`,
              );
              for (const tool of tools) {
                if (tool.status === "enabled" || tool.status === "ENABLED") {
                  names.add(tool.name);
                }
              }
            } catch {
              /* ignore per-source failures */
            }
          }),
        );
        setIntegrationTools([...names].sort());
      })
      .catch(() => setIntegrationTools([]));
  }, []);

  function patch(partial: Partial<VoiceAgentConfigFormState>) {
    onChange({ ...value, ...partial });
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Core</h2>
        <Field label="Greeting">
          <Input
            value={value.greeting}
            onChange={(event) => patch({ greeting: event.target.value })}
          />
        </Field>
        <Field label="System prompt">
          <Textarea
            rows={5}
            value={value.system_prompt}
            onChange={(event) => patch({ system_prompt: event.target.value })}
          />
        </Field>
        <div className="space-y-2 rounded-md border p-3">
          <p className="text-sm font-medium">Improve prompt…</p>
          <Textarea
            rows={2}
            value={refineInstruction}
            onChange={(event) => onRefineInstructionChange(event.target.value)}
            placeholder="e.g. Make it shorter and always offer a human handoff for payments"
          />
          <Button
            size="sm"
            variant="outline"
            disabled={busy || !refineInstruction.trim()}
            onClick={onImprovePrompt}
          >
            Apply suggestion into editor
          </Button>
          <p className="text-muted-foreground text-xs">
            Draft-only — never auto-publishes. Requires OPENAI_API_KEY on the API.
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
          <Field label="Model">
            <Input value={value.model} onChange={(event) => patch({ model: event.target.value })} />
          </Field>
          <Field label="Voice">
            <Input value={value.voice} onChange={(event) => patch({ voice: event.target.value })} />
          </Field>
          <Field label="Temperature">
            <Input
              type="number"
              min={0}
              max={2}
              step={0.1}
              value={value.temperature}
              onChange={(event) => patch({ temperature: Number(event.target.value) })}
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
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Tools</h2>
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
                <label key={tool} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={value.integration_tools.includes(tool)}
                    onChange={(event) =>
                      patch({
                        integration_tools: toggleList(
                          value.integration_tools,
                          tool,
                          event.target.checked,
                        ),
                      })
                    }
                  />
                  <span className="font-mono text-xs">{tool}</span>
                </label>
              ))}
            </div>
          </div>
        ) : null}
        <Field label="Default handoff queue">
          <select
            className="h-9 w-full rounded-md border px-3 text-sm"
            value={value.default_queue_id || ""}
            onChange={(event) => patch({ default_queue_id: event.target.value || null })}
          >
            <option value="">None</option>
            {queues.map((queue) => (
              <option key={queue.id} value={queue.id}>
                {queue.name}
              </option>
            ))}
          </select>
        </Field>
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Recording</h2>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="recording_required">Recording required</Label>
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
          <Label htmlFor="read_recording_disclosure">Speak disclosure before recording</Label>
          <Switch
            id="read_recording_disclosure"
            checked={value.read_recording_disclosure}
            onCheckedChange={(checked) => patch({ read_recording_disclosure: checked })}
          />
        </div>
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="text-sm font-medium">Transcription & speech</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="STT model">
            <Input
              value={value.transcription_config.stt_model}
              onChange={(event) =>
                patch({
                  transcription_config: {
                    ...value.transcription_config,
                    stt_model: event.target.value,
                  },
                })
              }
            />
          </Field>
          <Field label="TTS model">
            <Input
              value={value.transcription_config.tts_model}
              onChange={(event) =>
                patch({
                  transcription_config: {
                    ...value.transcription_config,
                    tts_model: event.target.value,
                  },
                })
              }
            />
          </Field>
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
              {AMBIENT.map((row) => (
                <option key={row.value || "none"} value={row.value}>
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
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium">Sub-agents</h2>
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
        </div>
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
            </div>
          ))
        )}
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <button
          type="button"
          className="flex w-full items-center justify-between text-left text-sm font-medium"
          onClick={() => setAdvancedOpen((open) => !open)}
        >
          Advanced
          <span className="text-muted-foreground text-xs">{advancedOpen ? "Hide" : "Show"}</span>
        </button>
        {advancedOpen ? (
          <div className="space-y-4 pt-2">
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
        ) : null}
      </section>
    </div>
  );
}
