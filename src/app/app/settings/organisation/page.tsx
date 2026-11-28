"use client";

import { useUnsavedGuard } from "@/lib/use-unsaved-guard";
import { useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, getOrganisationId, tenantApi, type OrganisationRecord } from "@/lib/api";
import { SampleBanner, SampleOffer } from "@/components/activation/sample";
import { showsSample, useOnboardingProfile, sampleSuperseded } from "@/lib/activation";
import { useSessionStore } from "@/stores/session";

export default function OrganisationPage() {
  const sessionReady = useSessionStore((state) => state.status === "ready");
  const role = useSessionStore((state) => state.principal?.role);
  const canManage = role === "owner";
  const [record, setRecord] = useState<OrganisationRecord | null>(null);
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [timezone, setTimezone] = useState("");
  const [billingEmail, setBillingEmail] = useState("");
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
        setBillingEmail(organisation.billing_email ?? "");
        setError("");
      })
      .catch((caught) => {
        setError(caught instanceof ApiError ? caught.message : "Could not load the organisation.");
      })
      .finally(() => setLoading(false));
  }, [sessionReady]);

  const dirty = Boolean(
    record &&
      (name !== (record.name ?? "") ||
        country !== (record.country_code ?? "") ||
        timezone !== (record.default_timezone ?? "") ||
        billingEmail !== (record.billing_email ?? "")),
  );
  useUnsavedGuard(dirty);

  async function save() {
    setError("");
    try {
      const updated = await tenantApi<OrganisationRecord>("/organisations/me", {
        method: "PATCH",
        body: JSON.stringify({
          name,
          country_code: country,
          default_timezone: timezone,
          billing_email: billingEmail,
        }),
      });
      setRecord(updated);
      setName(updated.name);
      setCountry(updated.country_code);
      setTimezone(updated.default_timezone);
      setBillingEmail(updated.billing_email ?? "");
      setToast("Organisation saved.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save the organisation.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Organisation"
        eyebrow="Settings"
        description="Workspace profile and billing contact."
      />
      <Card className="rounded-xl shadow-sm">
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
              data-cy="org-name"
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
          <div className="space-y-1.5">
            <Label htmlFor="org-billing-email">Billing email</Label>
            <Input
              id="org-billing-email"
              type="email"
              value={billingEmail}
              disabled={loading || !canManage}
              onChange={(event) => setBillingEmail(event.target.value)}
            />
            <p className="text-muted-foreground text-xs">
              Used for Paystack checkout and billing-related receipts.
            </p>
          </div>
          {error ? <p className="text-sm text-critical">{error}</p> : null}
          {!canManage ? (
            <p className="text-muted-foreground text-xs">Only the owner can edit organisation details.</p>
          ) : null}
          <Button
            variant="brand"
            disabled={loading || !canManage || !name.trim() || !dirty}
            onClick={() => void save()}
          >
            Save organisation
          </Button>
        </CardContent>
      </Card>
      {canManage ? <SampleDataCard /> : null}
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}

/** ACT-31: sample data can be removed in one click from Settings → Organisation. */
function SampleDataCard() {
  const { profile, error, reload } = useOnboardingProfile(true);
  return (
    <Card className="rounded-xl shadow-sm" data-cy="settings-sample-data">
      <CardHeader>
        <CardTitle>Sample data</CardTitle>
        <CardDescription>
          Simulated conversations that show what good looks like. They never count in real metrics, billing or exports.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <p className="text-critical text-sm">Couldn’t load the sample data status.</p>
        ) : !profile ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : showsSample(profile) ? (
          <SampleBanner onRemoved={reload} autoOff={sampleSuperseded(profile)} />
        ) : profile.has_real_conversations ? (
          <p className="text-muted-foreground text-sm">No sample data. This workspace has real conversations, so sample data stays off.</p>
        ) : (
          <SampleOffer onEnabled={reload} />
        )}
      </CardContent>
    </Card>
  );
}
