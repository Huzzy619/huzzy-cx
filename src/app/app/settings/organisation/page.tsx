"use client";

import { Building2, Globe, ShieldAlert } from "lucide-react";
import { useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function OrganisationPage() {
  const [name, setName] = useState("Northstar Financial");
  const [domain, setDomain] = useState("northstar.example");
  const [region, setRegion] = useState("EU (Frankfurt)");
  const [timezone, setTimezone] = useState("Europe/London");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toast, setToast] = useState("");

  return (
    <main className="space-y-6">
      <PageHeader
        title="Organisation"
        description="Profile, data residency and workspace preferences."
      />
      <SettingsNav />

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader>
            <CardTitle>Company profile</CardTitle>
            <CardDescription>Appears across the console and invoices</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="org-name">Organisation name</Label>
              <Input id="org-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="org-domain">Primary domain</Label>
              <Input id="org-domain" value={domain} onChange={(e) => setDomain(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Data region</Label>
                <Select value={region} onValueChange={setRegion}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EU (Frankfurt)">EU (Frankfurt)</SelectItem>
                    <SelectItem value="UK (London)">UK (London)</SelectItem>
                    <SelectItem value="US (Virginia)">US (Virginia)</SelectItem>
                    <SelectItem value="Africa (Lagos)">Africa (Lagos)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Timezone</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Europe/London">Europe/London</SelectItem>
                    <SelectItem value="Africa/Lagos">Africa/Lagos</SelectItem>
                    <SelectItem value="America/New_York">America/New_York</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                <Globe size={13} /> Data never leaves the selected region.
              </span>
              <Button
                onClick={() => setToast("Organisation settings saved locally in this preview.")}
              >
                Save changes
              </Button>
            </div>
          </CardContent>
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <span className="bg-muted text-muted-foreground mb-1 grid size-8 place-items-center rounded-lg">
                <Building2 size={16} />
              </span>
              <CardTitle className="text-base">Workspace</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              {(
                [
                  ["Plan", "Enterprise"],
                  ["Seats", "24 of 40"],
                  ["Region", region],
                ] as const
              ).map(([label, value]) => (
                <div className="flex justify-between gap-3" key={label}>
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-red-300/50">
            <CardHeader className="pb-2">
              <span className="mb-1 grid size-8 place-items-center rounded-lg bg-red-500/10 text-red-700 dark:text-red-300">
                <ShieldAlert size={16} />
              </span>
              <CardTitle className="text-base">Danger zone</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-muted-foreground text-sm">
                Deleting the organisation removes all conversations, workflows and configuration
                permanently.
              </p>
              <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
                Delete organisation
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>

      <ActionDialog
        open={deleteOpen}
        destructive
        title="Delete Northstar Financial?"
        description="This permanently removes the workspace."
        consequence="All data would be irreversibly deleted. This preview performs no deletion."
        confirmLabel="Delete organisation"
        onConfirm={() => setToast("Deletion is disabled in this preview.")}
        onClose={() => setDeleteOpen(false)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
