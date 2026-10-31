"use client";

import { Download, FileLock2, ScrollText, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { auditLog } from "@/lib/settings-data";
import { maskPII } from "@/lib/pii";
import { cn } from "@/lib/utils";

const retentionOptions = ["30 days", "90 days", "180 days", "1 year", "7 years"];

export default function CompliancePage() {
  const [voice, setVoice] = useState("180 days");
  const [transcript, setTranscript] = useState("1 year");
  const [messages, setMessages] = useState("1 year");
  const [recording, setRecording] = useState(true);
  const [redaction, setRedaction] = useState(true);
  const [toast, setToast] = useState("");

  return (
    <main className="space-y-6">
      <PageHeader
        title="Compliance & data"
        description="Retention, redaction and audit history."
        actions={
          <Button onClick={() => setToast("Compliance policy saved in this preview.")}>
            Save policy
          </Button>
        }
      />
      <SettingsNav />

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader>
            <CardTitle>Data retention</CardTitle>
            <CardDescription>How long each record type is kept before deletion</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(
              [
                ["Voice recordings", voice, setVoice, FileLock2],
                ["Transcripts", transcript, setTranscript, ScrollText],
                ["Messages & emails", messages, setMessages, ShieldCheck],
              ] as const
            ).map(([label, value, setter, Icon]) => (
              <div
                key={label}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3 py-3"
              >
                <span className="inline-flex items-center gap-2 text-sm font-medium">
                  <Icon size={14} className="text-muted-foreground" /> {label}
                </span>
                <Select value={value} onValueChange={setter}>
                  <SelectTrigger className="w-[140px]" size="sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {retentionOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}

            <div className="space-y-3 border-t pt-4">
              <div>
                <h3 className="font-semibold">Controls</h3>
                <p className="text-muted-foreground text-sm">Applied across all channels</p>
              </div>
              <div className="flex items-start justify-between gap-4 rounded-xl border px-3 py-3">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Pause recording during payment entry</Label>
                  <p className="text-muted-foreground text-xs">
                    Card numbers are never captured on recordings
                  </p>
                </div>
                <Switch checked={recording} onCheckedChange={setRecording} />
              </div>
              <div className="flex items-start justify-between gap-4 rounded-xl border px-3 py-3">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Automatic PII redaction</Label>
                  <p className="text-muted-foreground text-xs">
                    Names, cards and account numbers masked in transcripts and exports
                  </p>
                </div>
                <Switch checked={redaction} onCheckedChange={setRedaction} />
              </div>
            </div>
          </CardContent>
        </Card>

        <aside>
          <Card>
            <CardHeader className="pb-2">
              <span className="bg-muted text-muted-foreground mb-1 grid size-8 place-items-center rounded-lg">
                <Download size={16} />
              </span>
              <CardTitle className="text-base">Data subject requests</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-muted-foreground text-sm">
                Export or erase all data for a customer, mapped to GDPR / NDPR requirements.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setToast("Export request queued in this preview — no file is produced.")
                }
              >
                Request export
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Audit log</CardTitle>
          <CardDescription>Recent sensitive actions across the workspace</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {auditLog.map((event) => (
            <div key={event.id} className="flex items-start gap-3 text-sm">
              <span
                className={cn(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  event.tone === "sensitive" ? "bg-amber-500" : "bg-muted-foreground/40",
                )}
              />
              <div className="min-w-0 flex-1">
                <p>
                  <b>{event.actor}</b> {event.action}{" "}
                  <span className="text-muted-foreground">{maskPII(event.target)}</span>
                </p>
              </div>
              <time className="text-muted-foreground shrink-0 text-xs">{event.time}</time>
            </div>
          ))}
        </CardContent>
      </Card>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
