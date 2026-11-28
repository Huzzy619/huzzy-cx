"use client";

import { FormSection } from "@/components/console/form-section";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Field, type SectionProps } from "@/components/studio/sections/shared";

export function SpeechSection({ value, patch, data }: SectionProps) {
  return (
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
              {(data.catalog?.ambient || []).map((row) => (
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
  );
}
