"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError, tenantApi } from "@/lib/api";

type ActionDetail = {
  id: string;
  status: string;
  amount: string;
  currency: string;
  code?: string;
};

export default function ApprovalDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [row, setRow] = useState<ActionDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    tenantApi<ActionDetail>(`/actions/${params.id}`)
      .then(setRow)
      .catch(() => setError("Could not load this approval."));
  }, [params.id]);

  async function decide(action: "approve" | "reject") {
    setError("");
    try {
      await tenantApi(`/actions/${params.id}/${action}`, { method: "POST" });
      router.push("/app/supervisor/approvals");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The decision was not recorded.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader title="Approval" description="Review the action and amount, then resume it." />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-3">
            {row?.code || "High-risk action"}
            {row ? <Badge variant="outline">{row.status}</Badge> : null}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-2xl font-semibold">
            {row ? `${row.amount} ${row.currency}` : "Loading"}
          </p>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex gap-2">
            <Button onClick={() => void decide("approve")}>Approve</Button>
            <Button variant="outline" onClick={() => void decide("reject")}>
              Reject
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
