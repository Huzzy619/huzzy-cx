"use client";

/**
 * Compatibility entry point. The form now lives one file per section under
 * `components/studio/sections/` (S30); the studio page renders one section at
 * a time. This composes all of them for any caller that wants the whole form.
 */

import { Bot, Layers, Mic, Settings2, Sparkles, Wrench } from "lucide-react";

import { SectionRailLayout } from "@/components/console/section-rail";
import type { VoiceAgentConfigFormState } from "@/components/studio/config-model";
import { AdvancedSection } from "@/components/studio/sections/advanced";
import { CoreSection } from "@/components/studio/sections/core";
import { RecordingSection } from "@/components/studio/sections/recording";
import { useStudioData } from "@/components/studio/sections/shared";
import { SpeechSection } from "@/components/studio/sections/speech";
import { SubAgentsSection } from "@/components/studio/sections/sub-agents";
import { ToolsSection } from "@/components/studio/sections/tools";

export * from "@/components/studio/config-model";

type Props = {
  value: VoiceAgentConfigFormState;
  onChange: (next: VoiceAgentConfigFormState) => void;
  contactCentreId?: string | null;
  refineInstruction: string;
  onRefineInstructionChange: (value: string) => void;
  onImprovePrompt: () => void;
  busy?: boolean;
};

export function VoiceAgentConfigForm({
  value,
  onChange,
  contactCentreId,
  refineInstruction,
  onRefineInstructionChange,
  onImprovePrompt,
  busy,
}: Props) {
  const data = useStudioData(contactCentreId);
  const patch = (partial: Partial<VoiceAgentConfigFormState>) => onChange({ ...value, ...partial });
  const common = { value, patch, data };
  return (
    <SectionRailLayout
      sections={[
        { id: "sec-core", label: "Core", icon: Sparkles },
        { id: "sec-tools", label: "Tools", icon: Wrench },
        { id: "sec-recording", label: "Recording", icon: Mic },
        { id: "sec-speech", label: "Speech", icon: Bot },
        { id: "sec-subagents", label: "Sub-agents", icon: Layers },
        { id: "sec-advanced", label: "Advanced", icon: Settings2 },
      ]}
    >
      <CoreSection
        {...common}
        refineInstruction={refineInstruction}
        onRefineInstructionChange={onRefineInstructionChange}
        onImprovePrompt={onImprovePrompt}
        busy={busy}
      />
      <ToolsSection {...common} />
      <RecordingSection {...common} />
      <SpeechSection {...common} />
      <SubAgentsSection {...common} />
      <AdvancedSection {...common} />
    </SectionRailLayout>
  );
}
