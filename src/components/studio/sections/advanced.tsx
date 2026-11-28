"use client";

import { useState } from "react";
import { FormSection } from "@/components/console/form-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Field, PipelineLayerFields, type SectionProps } from "@/components/studio/sections/shared";

export function AdvancedSection({ value, patch, data }: SectionProps) {
  // Shown on its own in the studio, so open by default.
  const [advancedOpen, setAdvancedOpen] = useState(true);
  return (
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
                providers={data.catalog?.llm}
                customEndpoints={(data.catalog?.custom_endpoints || []).filter(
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
                providers={data.catalog?.stt}
                customEndpoints={(data.catalog?.custom_endpoints || []).filter(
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
                providers={data.catalog?.tts}
                customEndpoints={(data.catalog?.custom_endpoints || []).filter(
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
  );
}
