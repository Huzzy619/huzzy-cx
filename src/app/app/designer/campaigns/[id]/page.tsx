"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";

type Campaign = { id: string; name: string; status: string };
type Contact = { id: string; phone_number?: string; status: string };
type Attempt = { id: string; status: string };

export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function load() {
    const [row, contactRows, attemptRows] = await Promise.all([
      tenantApi<Campaign>(`/campaigns/${params.id}`),
      tenantPage<Contact>(`/campaigns/${params.id}/contacts`),
      tenantPage<Attempt>(`/campaigns/${params.id}/attempts`),
    ]);
    setCampaign(row);
    setContacts(contactRows);
    setAttempts(attemptRows);
  }

  useEffect(() => {
    load().catch(() => setError("Could not load this campaign."));
  }, [params.id]);

  async function command(action: "start" | "pause" | "resume" | "cancel") {
    setError("");
    try {
      await tenantApi(`/campaigns/${params.id}/${action}`, {
        method: "POST",
        body: action === "pause" ? JSON.stringify({ reason: "" }) : undefined,
      });
      setToast(`Campaign ${action} requested.`);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The campaign command failed.");
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title={campaign?.name ?? "Campaign"}
        description="Contacts, attempts, and the live run controls."
        actions={campaign ? <Badge variant="outline">{campaign.status}</Badge> : null}
      />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void command("start")}>Start</Button>
        <Button variant="outline" onClick={() => void command("pause")}>Pause</Button>
        <Button variant="outline" onClick={() => void command("resume")}>Resume</Button>
        <Button variant="outline" onClick={() => void command("cancel")}>Cancel</Button>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <h2 className="text-sm font-medium">Contacts</h2>
      <Table>
        <TableBody>
          {contacts.length === 0 ? (
            <TableRow><TableCell className="text-muted-foreground">No contacts yet.</TableCell></TableRow>
          ) : contacts.map((contact) => (
            <TableRow key={contact.id}>
              <TableCell>{contact.phone_number || contact.id}</TableCell>
              <TableCell>{contact.status}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <h2 className="text-sm font-medium">Attempts</h2>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Status</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {attempts.length === 0 ? (
            <TableRow><TableCell className="text-muted-foreground">No attempts yet.</TableCell></TableRow>
          ) : attempts.map((attempt) => (
            <TableRow key={attempt.id}><TableCell>{attempt.status}</TableCell></TableRow>
          ))}
        </TableBody>
      </Table>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
