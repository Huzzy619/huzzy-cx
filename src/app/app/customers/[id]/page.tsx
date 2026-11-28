"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { InteractionsTable } from "@/components/interactions-table";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, tenantApi } from "@/lib/api";
import { formatDuration, timeAgo } from "@/lib/format";
import { initialsFor } from "@/lib/roles";
import { interactionSeconds, loadInteractions, type InteractionRow } from "@/lib/interactions";

type Customer = { id: string; display_name: string; external_reference: string };

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [rows, setRows] = useState<InteractionRow[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      tenantApi<Customer>(`/customers/${id}`),
      loadInteractions(id).catch(() => [] as InteractionRow[]),
    ])
      .then(([c, mine]) => {
        setCustomer(c);
        setRows(mine);
      })
      .catch((caught) =>
        setError(caught instanceof ApiError && caught.status === 404 ? "This customer doesn’t exist or was removed." : "Could not load this customer."),
      );
  }, [id]);

  const summary = useMemo(() => {
    const done = rows.map(interactionSeconds).filter((v): v is number => v != null);
    return {
      total: rows.length,
      last: rows[0]?.started_at ?? null,
      avg: done.length ? done.reduce((a, b) => a + b, 0) / done.length : null,
      unresolved: rows.filter((r) => r.status !== "completed" || r.disposition_code === "escalated").length,
    };
  }, [rows]);

  return (
    <div className="space-y-6">
      <Link href="/app/customers" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft size={14} /> Back to customers
      </Link>

      {error ? (
        <p role="alert" className="text-sm text-critical">{error}</p>
      ) : !customer ? (
        <div className="space-y-3">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4">
            <span className="bg-brand/10 text-brand-text grid size-14 place-items-center rounded-full text-lg font-semibold">
              {initialsFor(customer.display_name)}
            </span>
            <PageHeader
              className="mb-0"
              title={customer.display_name}
              description={customer.external_reference ? `Reference ${customer.external_reference}` : "No reference on file"}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Interactions", String(summary.total)],
              ["Last contact", timeAgo(summary.last)],
              ["Average duration", formatDuration(summary.avg)],
              ["Escalated or open", String(summary.unresolved)],
            ].map(([label, value]) => (
              <Card key={label}>
                <CardHeader className="pb-2">
                  <CardDescription>{label}</CardDescription>
                  <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
                </CardHeader>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Conversation history</CardTitle>
              <CardDescription>Every call and chat with this customer, newest first.</CardDescription>
            </CardHeader>
            <CardContent>
              <InteractionsTable
                customerId={customer.id}
                hideCustomer
                emptyTitle="No conversations yet"
                emptyDescription="Once this customer contacts you, their calls and chats will be listed here."
              />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
