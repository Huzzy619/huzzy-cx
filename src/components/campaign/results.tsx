"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError, tenantApi } from "@/lib/api";
import { formatDateTime, humanize } from "@/lib/format";

export type Funnel = {
  contacts: number;
  dialled: number;
  reached: number;
  completed: number;
  resolved: number;
  attempts: number;
  by_disposition: { code: string; count: number }[];
  by_status: { status: string; count: number }[];
  updated_at: string;
};

export type ResultContact = {
  id: string;
  phone_number: string;
  status: string;
  attempt_count: number;
  finished_reason: string;
  next_available_at: string | null;
  time_zone: string;
};

type ContactDetail = {
  id: string;
  phone_number: string;
  name: string;
  attributes: Record<string, string>;
  consent_ref: string;
  consent_at: string | null;
  time_zone: string;
  status: string;
  attempt_count: number;
  finished_reason: string;
  attempts: {
    id: string;
    attempt_number: number;
    status: string;
    error_code: string;
    error_message: string;
    interaction_id: string | null;
    disposition: string;
    connected_at: string | null;
    ended_at: string | null;
    created_at: string;
  }[];
};

const STAGES = [
  { key: "dialled", label: "Dialled" },
  { key: "reached", label: "Reached" },
  { key: "completed", label: "Completed" },
  { key: "resolved", label: "Resolved" },
] as const;

/** STUDIO-64: dialled → reached → completed → resolved, as a share of the audience. */
export function FunnelChart({ funnel }: { funnel: Funnel }) {
  const base = Math.max(funnel.contacts, 1);
  return (
    <div className="space-y-2" data-cy="campaign-funnel">
      {STAGES.map((stage) => {
        const value = funnel[stage.key];
        const share = Math.round((value / base) * 100);
        return (
          <div key={stage.key} className="grid grid-cols-[96px_minmax(0,1fr)_88px] items-center gap-3 text-sm">
            <span className="text-muted-foreground">{stage.label}</span>
            <div className="bg-muted h-3 overflow-hidden rounded-full" role="img" aria-label={`${stage.label}: ${value} of ${funnel.contacts}`}>
              <div className="bg-brand h-full rounded-full transition-all" style={{ width: `${share}%` }} />
            </div>
            <span className="text-right tabular-nums" data-cy={`funnel-${stage.key}`}>
              {value.toLocaleString()} <span className="text-muted-foreground text-xs">({share}%)</span>
            </span>
          </div>
        );
      })}
      <p className="text-muted-foreground text-xs">
        Of {funnel.contacts.toLocaleString()} contact(s), {funnel.attempts.toLocaleString()} attempt(s) so far. Updated {formatDateTime(funnel.updated_at)}.
      </p>
    </div>
  );
}

export function DispositionList({ funnel }: { funnel: Funnel }) {
  if (!funnel.by_disposition.length) return <p className="text-muted-foreground text-sm">No conversation outcomes recorded yet.</p>;
  return (
    <ul className="grid gap-2 sm:grid-cols-3" data-cy="campaign-dispositions">
      {funnel.by_disposition.map((item) => (
        <li key={item.code} className="rounded-lg border p-2 text-sm">
          <span className="text-muted-foreground block text-xs">{item.code === "none" ? "No disposition" : humanize(item.code)}</span>
          <span className="font-semibold tabular-nums">{item.count.toLocaleString()}</span>
        </li>
      ))}
    </ul>
  );
}

export function ContactsTable({ contacts, attemptCap, onOpen }: { contacts: ResultContact[]; attemptCap: number; onOpen: (id: string) => void }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Phone</TableHead>
          <TableHead>Time zone</TableHead>
          <TableHead>State / attempts</TableHead>
          <TableHead>Next eligible</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {contacts.length === 0 ? (
          <TableRow>
            <TableCell colSpan={4} className="text-muted-foreground">
              No contacts yet.
            </TableCell>
          </TableRow>
        ) : (
          contacts.map((contact) => (
            <TableRow key={contact.id} className="hover:bg-muted/40 cursor-pointer" data-cy="result-contact" onClick={() => onOpen(contact.id)}>
              <TableCell>
                <button type="button" className="font-medium hover:underline">
                  {contact.phone_number}
                </button>
              </TableCell>
              <TableCell>{contact.time_zone || "Missing"}</TableCell>
              <TableCell>
                {humanize(contact.status)} · {contact.attempt_count}/{attemptCap}
                {contact.finished_reason ? <span className="text-muted-foreground block text-xs">{humanize(contact.finished_reason)}</span> : null}
              </TableCell>
              <TableCell>{contact.next_available_at ? formatDateTime(contact.next_available_at) : "—"}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

/** Per-contact outcome drawer (STUDIO-61 Results). Refetches when `version` changes (live updates). */
export function ContactDrawer({ campaignId, contactId, version, onClose }: { campaignId: string; contactId: string | null; version: number; onClose: () => void }) {
  const [detail, setDetail] = useState<ContactDetail | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!contactId) return;
    let cancelled = false;
    tenantApi<ContactDetail>(`/campaigns/${campaignId}/contacts/${contactId}`)
      .then((row) => {
        if (!cancelled) {
          setDetail(row);
          setError("");
        }
      })
      .catch((caught) => !cancelled && setError(caught instanceof ApiError ? caught.message : "Could not load this contact."));
    return () => {
      cancelled = true;
    };
  }, [campaignId, contactId, version]);

  return (
    <Sheet open={Boolean(contactId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md" data-cy="contact-drawer">
        <SheetHeader>
          <SheetTitle>{detail?.name || detail?.phone_number || "Contact"}</SheetTitle>
          <SheetDescription>{detail ? `${detail.phone_number} · ${detail.time_zone}` : "Loading…"}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-6 text-sm">
          {error ? <p className="text-critical">{error}</p> : null}
          {detail ? (
            <>
              <dl className="grid grid-cols-2 gap-2">
                <div>
                  <dt className="text-muted-foreground text-xs">State</dt>
                  <dd>{humanize(detail.status)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Attempts</dt>
                  <dd>{detail.attempt_count}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground text-xs">Consent</dt>
                  <dd>
                    {detail.consent_ref || "Missing"}
                    {detail.consent_at ? ` · ${formatDateTime(detail.consent_at)}` : ""}
                  </dd>
                </div>
                {Object.entries(detail.attributes)
                  .filter(([key]) => key !== "name")
                  .map(([key, value]) => (
                    <div key={key}>
                      <dt className="text-muted-foreground text-xs">{key}</dt>
                      <dd>{value || "—"}</dd>
                    </div>
                  ))}
              </dl>
              <div className="space-y-2">
                <p className="font-medium">Attempts and outcomes</p>
                {detail.attempts.length === 0 ? (
                  <p className="text-muted-foreground">Not dialled yet.</p>
                ) : (
                  <ol className="space-y-2">
                    {detail.attempts.map((attempt) => (
                      <li key={attempt.id} className="rounded-lg border p-2" data-cy="drawer-attempt">
                        <p className="font-medium">
                          Attempt {attempt.attempt_number}: {humanize(attempt.status)}
                          {attempt.disposition ? ` · ${humanize(attempt.disposition)}` : ""}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {formatDateTime(attempt.created_at)}
                          {attempt.connected_at ? ` · connected ${formatDateTime(attempt.connected_at)}` : ""}
                        </p>
                        {attempt.error_message || attempt.error_code ? <p className="text-critical text-xs">{attempt.error_message || attempt.error_code}</p> : null}
                        {attempt.interaction_id ? (
                          <Link href={`/app/interactions/${attempt.interaction_id}`} className="text-brand-text inline-flex items-center gap-1 text-xs font-medium hover:underline">
                            Open conversation <ExternalLink size={11} />
                          </Link>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
