"use client";

import { useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, getOrganisationId, tenantApi, type OrganisationRecord } from "@/lib/api";
import { useSessionStore } from "@/stores/session";

export default function OrganisationPage() {
  const sessionReady = useSessionStore((state) => state.status === "ready");
  const role = useSessionStore((state) => state.principal?.role);
  const canManage = role === "owner";
  const [record, setRecord] = useState<OrganisationRecord | null>(null);
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [timezone, setTimezone] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionReady || !getOrganisationId()) return;
    setLoading(true);
    tenantApi<OrganisationRecord>("/organisations/me")
      .then((organisation) => {
        setRecord(organisation);
        setName(organisation.name ?? "");
        setCountry(organisation.country_code ?? "");
        setTimezone(organisation.default_timezone ?? "");
        setError("");
      })
      .catch((caught) => {
        setError(caught instanceof ApiError ? caught.message : "Could not load the organisation.");
      })
      .finally(() => setLoading(false));
  }, [sessionReady]);

  async function save() {
    setError("");
    try {
      const updated = await tenantApi<OrganisationRecord>("/organisations/me", {
        method: "PATCH",
        body: JSON.stringify({
          name,
          country_code: country,
          default_timezone: timezone,
        }),
      });
      setRecord(updated);
      setName(updated.name);
      setCountry(updated.country_code);
      setTimezone(updated.default_timezone);
      setToast("Organisation saved.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save the organisation.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader title="Organisation" description="Name, country and the default timezone." />
      <SettingsNav />
      <Card>
        <CardHeader>
          <CardTitle>Company profile</CardTitle>
          <CardDescription>
            {loading ? "Loading the current organisation." : record?.slug || "Organisation"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="org-name">Organisation name</Label>
            <Input
              id="org-name"
              value={name}
              disabled={loading || !canManage}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="org-country">Country code</Label>
              <Input
                id="org-country"
                value={country}
                maxLength={2}
                disabled={loading || !canManage}
                onChange={(event) => setCountry(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="org-zone">Timezone</Label>
              <Input
                id="org-zone"
                value={timezone}
                disabled={loading || !canManage}
                onChange={(event) => setTimezone(event.target.value)}
              />
            </div>
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          {!canManage ? (
            <p className="text-muted-foreground text-xs">Only the owner can edit organisation details.</p>
          ) : null}
          <Button disabled={loading || !canManage || !name.trim()} onClick={() => void save()}>
            Save organisation
          </Button>
        </CardContent>
      </Card>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
