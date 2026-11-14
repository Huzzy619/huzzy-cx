"use client";

import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function PerformancePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Your performance"
        description="Personal handle time, CSAT and adherence once interactions are scored."
      />
      <Card>
        <CardHeader>
          <CardTitle>No scored interactions yet</CardTitle>
          <CardDescription>
            This page stays empty until you handle live interactions. Demo KPIs have been removed so
            empty workspaces are not mistaken for a busy week.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          Average handle time, CSAT, occupancy and adherence will appear here when quality scores and
          wrap-ups are recorded for your membership.
        </CardContent>
      </Card>
    </div>
  );
}
