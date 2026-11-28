import { humanize } from "@/lib/format";

/**
 * Words for domain enums (CMP-66). Add a value here when the API gains one; anything missing
 * falls back to humanize() so a raw code like "round_robin" never reaches the screen.
 */
export const ENUM_LABELS = {
  routingStrategy: {
    round_robin: "Round robin",
    longest_idle: "Longest idle",
  },
  delivery: {
    webrtc: "Browser softphone",
    sip_device: "SIP deskphone",
    pstn_forward: "Mobile forwarding",
  },
  agentStatus: {
    active: "Active",
    disabled: "Disabled",
  },
} as const satisfies Record<string, Record<string, string>>;

export type EnumKind = keyof typeof ENUM_LABELS;

export function enumLabel(kind: EnumKind, value: string | null | undefined): string {
  if (!value) return "—";
  const map = ENUM_LABELS[kind] as Record<string, string>;
  return map[value] ?? humanize(value);
}
