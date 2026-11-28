import { tenantPage, tenantPageWithTotal } from "@/lib/api";

export type InteractionRow = {
  id: string;
  channel: string;
  direction: string;
  status: string;
  queue?: { id: string; name: string } | null;
  customer?: { id: string; display_name: string } | null;
  started_at?: string | null;
  answered_at?: string | null;
  ended_at?: string | null;
  disposition_code?: string;
  is_simulation?: boolean;
  /** Sample data (ACT-32): simulated rows shown with a Sample badge, never counted as real. */
  is_sample?: boolean;
};

/** Newest first, so the most recent contact is always at the top. */
export function sortNewestFirst<T extends { started_at?: string | null }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => new Date(b.started_at ?? 0).getTime() - new Date(a.started_at ?? 0).getTime(),
  );
}

/** Pass a customer id to let the API filter, rather than filtering the latest 100 in the browser. */
export async function loadInteractions(customerId?: string): Promise<InteractionRow[]> {
  const filter = customerId ? `&customer_id=${encodeURIComponent(customerId)}` : "";
  const rows = await tenantPage<InteractionRow>(`/interactions?page_size=100${filter}`);
  return sortNewestFirst(rows);
}

/** The latest page of interactions (up to 100) and how many exist in total, for partial-data labels. */
export async function loadInteractionsWithTotal(customerId?: string): Promise<{ rows: InteractionRow[]; total: number }> {
  const filter = customerId ? `&customer_id=${encodeURIComponent(customerId)}` : "";
  const { items, total } = await tenantPageWithTotal<InteractionRow>(`/interactions?page_size=100${filter}`);
  return { rows: sortNewestFirst(items), total };
}

export function interactionSeconds(row: InteractionRow): number | null {
  if (!row.started_at || !row.ended_at) return null;
  const seconds = (new Date(row.ended_at).getTime() - new Date(row.started_at).getTime()) / 1000;
  return seconds >= 0 ? seconds : null;
}

export const CHANNEL_LABEL: Record<string, string> = {
  voice: "Voice",
  whatsapp: "WhatsApp",
  webchat: "Web chat",
  instagram: "Instagram",
  discord: "Discord",
  tiktok: "TikTok",
};
