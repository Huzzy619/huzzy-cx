"use client";

import { ArrowUpRight, Mail, MessageCircle, Phone, Send, Smartphone, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { audienceSegments, campaigns as seedCampaigns, type Campaign } from "@/lib/designer-data";
import { cn } from "@/lib/utils";

const channelIcon = {
  WhatsApp: MessageCircle,
  SMS: Smartphone,
  Voice: Phone,
  Email: Mail,
} as const;

const statusTone: Record<string, string> = {
  Draft: "border-violet-300 bg-violet-500/10 text-violet-800 dark:text-violet-300",
  Scheduled: "border-sky-300 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  Completed: "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  Paused: "border-amber-300 bg-amber-500/10 text-amber-800 dark:text-amber-300",
};

let idCounter = 0;

export default function CampaignsPage() {
  const [list, setList] = useState<Campaign[]>(seedCampaigns);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<Campaign["channel"]>("WhatsApp");
  const [audience, setAudience] = useState(audienceSegments[0]);
  const [message, setMessage] = useState("");
  const [schedule, setSchedule] = useState("Now");
  const [toast, setToast] = useState("");

  function createCampaign() {
    const campaign: Campaign = {
      id: `campaign-${idCounter++}-${Date.now()}`,
      name: name || "Untitled campaign",
      channel,
      audience,
      reach: 240 + Math.floor(Math.random() * 900),
      status: "Draft",
      sent: 0,
      engaged: 0,
      schedule: schedule === "Now" ? "Not scheduled" : schedule,
      message: message || "(no message set)",
    };
    setList((current) => [campaign, ...current]);
    setBuilderOpen(false);
    setName("");
    setMessage("");
    setToast("Campaign created as a local draft in this preview.");
  }

  return (
    <main className="space-y-6">
      <PageHeader
        title="Outbound campaigns"
        description="Reach customers proactively across voice and digital channels."
        actions={
          <Button onClick={() => setBuilderOpen(!builderOpen)}>
            {builderOpen ? "Close builder" : "New campaign"}
          </Button>
        }
      />

      {builderOpen ? (
        <Card>
          <CardHeader>
            <CardTitle>New campaign</CardTitle>
            <CardDescription>Configure before you schedule</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="camp-name">Campaign name</Label>
                <Input
                  id="camp-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Card activation reminder"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Channel</Label>
                <Select
                  value={channel}
                  onValueChange={(v) => setChannel(v as Campaign["channel"])}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(channelIcon) as Campaign["channel"][]).map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                <Label>Schedule</Label>
                <Select value={schedule} onValueChange={setSchedule}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Now">Now</SelectItem>
                    <SelectItem value="Scheduled 18 Oct, 08:30">Scheduled 18 Oct, 08:30</SelectItem>
                    <SelectItem value="Scheduled 21 Oct, 09:00">Scheduled 21 Oct, 09:00</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="camp-message">Message</Label>
              <Textarea
                id="camp-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Hi {{first_name}}, …"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                <Users size={13} /> Estimated reach updates after saving
              </span>
              <Button onClick={createCampaign}>
                <Send size={13} /> Create draft
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Audience</TableHead>
                <TableHead>Reach</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((campaign) => {
                const Icon = channelIcon[campaign.channel];
                const rate = campaign.sent
                  ? Math.round((campaign.engaged / campaign.sent) * 100)
                  : 0;
                return (
                  <TableRow key={campaign.id}>
                    <TableCell>
                      <Link
                        href={`/app/designer/campaigns/${campaign.id}`}
                        className="hover:text-brand font-medium"
                      >
                        {campaign.name}
                      </Link>
                      <span className="text-muted-foreground mt-0.5 block text-xs">
                        {campaign.schedule}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-muted-foreground inline-flex items-center gap-1.5">
                        <Icon size={12} /> {campaign.channel}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{campaign.audience}</TableCell>
                    <TableCell className="tabular-nums">
                      {campaign.reach.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {campaign.sent ? (
                        <div className="flex min-w-[120px] items-center gap-2">
                          <div className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
                            <div
                              className="bg-brand h-full rounded-full"
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                          <span className="text-xs tabular-nums">{rate}% engaged</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(statusTone[campaign.status])}>
                        {campaign.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/app/designer/campaigns/${campaign.id}`}
                        className="text-muted-foreground hover:text-foreground inline-flex"
                        aria-label={`Open ${campaign.name}`}
                      >
                        <ArrowUpRight size={14} />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="text-muted-foreground border-t py-3 text-xs">
          Illustrative campaigns · messages are never actually sent in this preview.
        </CardFooter>
      </Card>
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}
