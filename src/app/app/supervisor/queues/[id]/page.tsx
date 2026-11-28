"use client";

import { enumLabel } from "@/lib/labels";
import { ArrowLeft, ListOrdered } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { tenantPage } from "@/lib/api";

type Centre = { id: string; name: string };
type Queue = {
  id: string;
  name: string;
  routing_strategy: string;
  max_wait_seconds: number;
  is_active: boolean;
  contact_centre_id: string;
};

export default function QueueDetailPage() {
  const params = useParams<{ id: string }>();
  const [queue, setQueue] = useState<(Queue & { centre: string }) | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const centres = await tenantPage<Centre>("/contact-centres");
        for (const centre of centres) {
          const queues = await tenantPage<Queue>(`/contact-centres/${centre.id}/queues`);
          const match = queues.find((row) => row.id === params.id);
          if (match) {
            if (!cancelled) {
              setQueue({ ...match, centre: centre.name });
              setError("");
            }
            return;
          }
        }
        if (!cancelled) setError("Queue not found.");
      } catch {
        if (!cancelled) setError("Could not load queue.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  return (
    <main className="space-y-6">
      <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 w-fit" asChild>
        <Link href="/app/supervisor/queues">
          <ArrowLeft size={14} /> Back to queues
        </Link>
      </Button>

      {loading ? (
        <p className="text-muted-foreground text-sm">Loading…</p>
      ) : error || !queue ? (
        <>
          <PageHeader title="Queue not found" description={error || "This queue is not in your workspace."} />
        </>
      ) : (
        <>
          <PageHeader
            title={queue.name}
            eyebrow="Queue"
            description={`${queue.centre} · ${enumLabel("routingStrategy", queue.routing_strategy)}`}
            actions={
              <Badge variant="outline">{queue.is_active ? "Active" : "Inactive"}</Badge>
            }
          />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ListOrdered size={16} /> Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="flex justify-between gap-3 border-b pb-2 sm:block sm:border-0 sm:pb-0">
                <span className="text-muted-foreground">Contact centre</span>
                <p className="font-medium">{queue.centre}</p>
              </div>
              <div className="flex justify-between gap-3 border-b pb-2 sm:block sm:border-0 sm:pb-0">
                <span className="text-muted-foreground">Routing</span>
                <p className="font-medium">{enumLabel("routingStrategy", queue.routing_strategy)}</p>
              </div>
              <div className="flex justify-between gap-3 border-b pb-2 sm:block sm:border-0 sm:pb-0">
                <span className="text-muted-foreground">Max wait</span>
                <p className="font-medium">{queue.max_wait_seconds}s</p>
              </div>
              <div className="flex justify-between gap-3 sm:block">
                <span className="text-muted-foreground">Status</span>
                <p className="font-medium">{queue.is_active ? "Active" : "Inactive"}</p>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </main>
  );
}
