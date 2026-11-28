/** Form state for a voice agent config and its mapping to and from the API. */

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
  /** Legacy model id, passed through untouched (the pipeline pickers own model choice). */
  model?: string;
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

export const EMPTY_LAYER: PipelineLayerForm = {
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

export type CatalogModel = { id: string; label?: string; inference_id?: string | null };
export type CatalogVoice = { id: string; label?: string };
export type CatalogProvider = {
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
export function recordingSummary(value: {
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
    // Kept as-is so a legacy model id the pipeline pickers can't show is not wiped on save.
    model: String(raw.model ?? ""),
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
    model: form.model ?? "",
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
