"use client";

import { useCallback, useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type Centre = { id: string; name: string; timezone: string; is_active: boolean };

export default function ContactCentresPage() {
  const [rows, setRows] = useState<Centre[]>([]);
  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("Africa/Lagos");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setRows(await tenantPage<Centre>("/contact-centres"));
  }, []);

  useEffect(() => {
    load()
      .catch((caught) => {
        setError(caught instanceof ApiError ? caught.message : "Could not load contact centres.");
      })
      .finally(() => setLoading(false));
  }, [load]);

  async function createCentre() {
    setError("");
    try {
      await tenantApi("/contact-centres", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), timezone: timezone.trim() || "Africa/Lagos" }),
      });
      setName("");
      setToast("Contact centre created.");
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not create the contact centre.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Contact centres"
        description="Centres group queues, trunks and voice agents for a site."
      />
      <SettingsNav />
      <Card>
        <CardHeader>
          <CardTitle>New contact centre</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="centre-name">Name</Label>
            <Input
              id="centre-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Lagos HQ"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="centre-zone">Timezone</Label>
            <Input
              id="centre-zone"
              value={timezone}
              onChange={(event) => setTimezone(event.target.value)}
            />
          </div>
          <Button disabled={!name.trim()} onClick={() => void createCentre()}>
            Create centre
          </Button>
        </CardContent>
      </Card>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Timezone</TableHead>
            <TableHead>Active</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={3} className="text-muted-foreground">
                Loading…
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} className="text-muted-foreground">
                No contact centres yet.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.timezone}</TableCell>
                <TableCell>{row.is_active ? "Yes" : "No"}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
