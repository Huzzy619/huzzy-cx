import { personaLanding, type Persona } from "@/lib/persona";

const ROLE_PERSONA: Record<string, Persona> = {
  owner: "owner",
  admin: "admin",
  finance: "admin",
  supervisor: "supervisor",
  qa: "supervisor",
  agent: "agent",
};

export const ROLE_LABEL: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  supervisor: "Supervisor",
  agent: "Agent",
  qa: "Quality analyst",
  finance: "Finance approver",
};

export const INVITE_ROLES = ["admin", "supervisor", "agent", "qa", "finance"] as const;

export function personaForRole(role: string | null | undefined): Persona {
  if (!role) return "agent";
  return ROLE_PERSONA[role] ?? "agent";
}

export function landingForRole(role: string | null | undefined) {
  return personaLanding[personaForRole(role)];
}

export function roleLabel(role: string | null | undefined) {
  if (!role) return "Member";
  return ROLE_LABEL[role] ?? role;
}

export function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "K";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function secretFromOtpAuth(uri: string | null) {
  if (!uri) return "";
  try {
    return new URL(uri).searchParams.get("secret") ?? "";
  } catch {
    return "";
  }
}
