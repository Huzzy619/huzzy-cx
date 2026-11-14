"use client";

import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings-nav";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function CompliancePage() {
  return (
    <main className="space-y-6">
      <PageHeader
        title="Compliance & data"
        description="Retention, redaction and audit history."
      />
      <SettingsNav />
      <Card>
        <CardHeader>
          <CardTitle>Compliance controls are not connected yet</CardTitle>
          <CardDescription>
            Retention policies and the live audit log will appear here when NDPA workflows are
            wired. Demo audit entries have been removed.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          Security-sensitive actions already write to the server audit trail for authentication
          events; a console export of those events is the next step.
        </CardContent>
      </Card>
    </main>
  );
}