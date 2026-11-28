"use client";

import { FormSection } from "@/components/console/form-section";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { recordingSummary } from "@/components/studio/config-model";
import { Field, type SectionProps } from "@/components/studio/sections/shared";

export function RecordingSection({ value, patch }: SectionProps) {
  return (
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
  );
}
