"use client";

import {
  ArrowLeft,
  CalendarClock,
  Check,
  Mail,
  MessageCircle,
  Phone,
  Send,
  Smartphone,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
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
import { Textarea } from "@/components/ui/textarea";
import { audienceSegments, campaigns } from "@/lib/designer-data";
import { cn } from "@/lib/utils";

const channels = [
  { id: "WhatsApp", icon: MessageCircle },
  { id: "SMS", icon: Smartphone },
  { id: "Voice", icon: Phone },
  { id: "Email", icon: Mail },
] as const;

export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>();
  const base = campaigns.find((item) => item.id === params.id);
  const [name, setName] = useState(base?.name ?? "Untitled campaign");
  const [channel, setChannel] = useState<string>(base?.channel ?? "WhatsApp");
  const [audience, setAudience] = useState(base?.audience ?? audienceSegments[0]);
  const [message, setMessage] = useState(base?.message ?? "");
  const [schedule] = useState(base?.schedule ?? "Not scheduled");
  const [launchOpen, setLaunchOpen] = useState(false);
  const [tested, setTested] = useState(false);
  const [toast, setToast] = useState("");
  const reach = base?.reach ?? 240;

  return (
    <main className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 mb-2 w-fit" asChild>
          <Link href="/app/designer/campaigns">
            <ArrowLeft size={14} /> Campaigns
          </Link>
        </Button>
        <PageHeader
          className="mb-0"
          title={name}
          description={`${base ? base.schedule : "New local draft"} · ${base?.status ?? "Draft"}`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setTested(true);
                  setToast("Test message sent to your preview inbox only.");
                }}
              >
                <Send size={13} /> Send test
              </Button>
              <Button onClick={() => setLaunchOpen(true)}>Launch campaign</Button>
            </div>
          }
        />
        <p className="text-muted-foreground mt-1 text-xs tracking-wide uppercase">
          Campaign · {channel.toUpperCase()}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader>
            <CardTitle>Configuration</CardTitle>
            <CardDescription>Who receives this, and what they see</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="detail-name">Campaign name</Label>
              <Input id="detail-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>Channel</Label>
              <div className="flex flex-wrap gap-2">
                {channels.map(({ id, icon: Icon }) => (
                  <Button
                    key={id}
                    type="button"
                    size="sm"
                    variant={channel === id ? "default" : "outline"}
                    onClick={() => setChannel(id)}
                  >
                    <Icon size={14} /> {id}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Audience</Label>
              <Select value={audience} onValueChange={setAudience}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {audienceSegments.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="detail-message">Message</Label>
              <Textarea
                id="detail-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Use {{first_name}}, {{amount}}, {{date}} merge tags"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {["{{first_name}}", "{{amount}}", "{{date}}"].map((tag) => (
                <code
                  key={tag}
                  className="bg-muted rounded-md px-2 py-0.5 font-mono text-[11px]"
                >
                  {tag}
                </code>
              ))}
              <span className="text-muted-foreground text-xs">
                Merge tags personalise the message for each customer.
              </span>
            </div>
          </CardContent>
        </Card>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Reach &amp; schedule</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="bg-brand/10 text-brand grid size-9 place-items-center rounded-lg">
                  <Users size={16} />
                </span>
                <div>
                  <p className="text-lg font-semibold tabular-nums">{reach.toLocaleString()}</p>
                  <p className="text-muted-foreground text-xs">customers in this audience</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-sm">
                <CalendarClock size={14} className="text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">{schedule}</p>
                  <p className="text-muted-foreground text-xs">Send window</p>
                </div>
              </div>
              <div
                className={cn(
                  "text-muted-foreground flex items-start gap-2 rounded-lg border px-3 py-2 text-xs",
                )}
              >
                <Check size={13} className="mt-0.5 shrink-0 text-emerald-600" />
                A preview message will be shown before anything is sent.
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      <ActionDialog
        open={launchOpen}
        title={`Launch “${name}”?`}
        description={`${reach.toLocaleString()} customers · ${channel}`}
        consequence="Messages would begin sending to the selected audience on the chosen schedule. Nothing is sent in this preview."
        confirmLabel="Launch campaign"
        onConfirm={() => setToast("Launch preview confirmed. No messages sent.")}
        onClose={() => setLaunchOpen(false)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
      {tested ? (
        <div className="rounded-xl border border-emerald-300/50 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          Test message captured in the preview inbox — no external delivery occurred.
        </div>
      ) : null}
    </main>
  );
}
