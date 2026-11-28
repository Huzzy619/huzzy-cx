"use client";

import { FormSection } from "@/components/console/form-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_SYSTEM_PROMPT_TEMPLATE } from "@/components/studio/config-model";
import type { VoiceAgentConfigFormState } from "@/components/studio/config-model";
import { Field, type SectionProps } from "@/components/studio/sections/shared";

export function CoreSection({ value, patch, refineInstruction, onRefineInstructionChange, onImprovePrompt, busy, lint }: SectionProps & {
  refineInstruction: string;
  onRefineInstructionChange: (value: string) => void;
  onImprovePrompt: () => void;
  busy?: boolean;
  lint?: React.ReactNode;
}) {
  return (
      <FormSection id="sec-core" title="Core" description="Greeting, prompt, language, and call limits.">
        {lint}
        <Field label="Greeting">
          <Input
            id="greeting"
            data-cy="studio-greeting"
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
  );
}
