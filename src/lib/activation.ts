"use client";

import { useCallback, useEffect, useState } from "react";

import { tenantApi } from "@/lib/api";

/** Welcome answers, checklist dismissal and sample mode (S33 · ACT-01, ACT-30–32, FLEET-42). */
export type OnboardingProfile = {
  goal: "" | "inbound_calls" | "whatsapp" | "outbound" | "explore";
  industry: "" | "fintech" | "logistics" | "healthcare" | "retail" | "other";
  welcomed: boolean;
  welcome_skipped: boolean;
  recommended_template: string;
  checklist_dismissed: boolean;
  sample_mode: boolean;
  sample_count: number;
  sample_auto_off: boolean;
  has_real_conversations: boolean;
  first_test_at: string | null;
  first_real_conversation_at: string | null;
};

export type AgentTemplate = {
  key: string;
  name: string;
  industry: string;
  summary: string;
  greeting: string;
  tools: string[];
  mock_tools: string[];
  mock_tools_unavailable: string[];
  connect_later: string[];
  escalation: string;
  starter_suite_size: number;
};

export type TemplateBinding = {
  template_key: string;
  mock_tools: string[];
  mock_confirmed: boolean;
  blocks_live_channel: boolean;
  starter_suite_id: string | null;
};

export const GOALS = [
  { key: "inbound_calls", label: "Answer inbound calls" },
  { key: "whatsapp", label: "Answer WhatsApp" },
  { key: "outbound", label: "Run outbound campaigns" },
  { key: "explore", label: "Just explore" },
] as const;

export const INDUSTRIES = [
  { key: "fintech", label: "Fintech" },
  { key: "logistics", label: "Logistics" },
  { key: "healthcare", label: "Healthcare" },
  { key: "retail", label: "Retail" },
  { key: "other", label: "Other" },
] as const;

/** Plain names for the platform tools a template uses. */
export const TOOL_LABEL: Record<string, string> = {
  search_approved_knowledge: "Knowledge search",
  verify_caller_identity: "Verify caller",
  get_support_case: "Support case lookup",
  request_human_handoff: "Hand off to a person",
  end_interaction: "End conversation",
  transfer_to_subagent: "Transfer to sub-agent",
  getTransaction: "Transaction lookup",
};

export function saveProfile(body: Partial<{ goal: string; industry: string; skipped: boolean; checklist_dismissed: boolean }>) {
  return tenantApi<OnboardingProfile>("/onboarding/profile", { method: "POST", body: JSON.stringify(body) });
}

export function createFromTemplate(templateKey: string) {
  return tenantApi<{ agent_id: string; version_id: string; mock_tools: string[]; starter_suite_id: string | null }>(
    "/voice-agents/from-template",
    { method: "POST", body: JSON.stringify({ template_key: templateKey }) },
  );
}

export function enableSampleData() {
  return tenantApi<{ sample_mode: boolean; count: number }>("/sample-data", { method: "POST" });
}

export function removeSampleData() {
  return tenantApi<{ sample_mode: boolean; count: number }>("/sample-data", { method: "DELETE" });
}

/** The profile, or null while loading; `error` is set when it could not load (never shown as empty). */
export function useOnboardingProfile(enabled = true) {
  const [profile, setProfile] = useState<OnboardingProfile | null>(null);
  const [error, setError] = useState(false);
  const reload = useCallback(() => {
    if (!enabled) return;
    tenantApi<OnboardingProfile>("/onboarding/profile")
      .then((value) => {
        setProfile(value);
        setError(false);
      })
      .catch(() => setError(true));
  }, [enabled]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { profile, error, reload, setProfile };
}

/** Sample rows exist: the banner shows, offering removal (ACT-31). */
export function showsSample(profile: OnboardingProfile | null) {
  return Boolean(profile && profile.sample_count > 0);
}

/** Metrics run in sample mode only while nothing real exists yet (ACT-32). */
export function sampleMetrics(profile: OnboardingProfile | null) {
  return Boolean(profile && profile.sample_count > 0 && !profile.has_real_conversations);
}

/** The first real conversation arrived while sample rows remain. */
export function sampleSuperseded(profile: OnboardingProfile | null) {
  return Boolean(profile && profile.sample_count > 0 && (profile.has_real_conversations || profile.sample_auto_off));
}
