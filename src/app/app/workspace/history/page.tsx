"use client";

import { ArrowUpRight, Clock3, Download, Filter, MessageCircle, Phone, Search, Sparkles } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface HistoryRow {
  id: string;
  customer: string;
  initials: string;
  color: string;
  channel: "Voice" | "Chat" | "WhatsApp" | "AI";
  queue: string;
  date: string;
  duration: string;
  disposition: string;
  csat: number | null;
}

const rows: HistoryRow[] = [
  { id: "KX-2841", customer: "Mia Chen", initials: "MC", color: "peach", channel: "Voice", queue: "Payment support", date: "Today 10:38", duration: "04:32", disposition: "Resolved with follow-up", csat: 5 },
  { id: "KX-2840", customer: "Jordan Lee", initials: "JL", color: "blue", channel: "AI", queue: "Card services", date: "Today 10:31", duration: "08:10", disposition: "Escalated to specialist", csat: 4 },
  { id: "KX-2839", customer: "Sam Rivera", initials: "SR", color: "lavender", channel: "Chat", queue: "Account access", date: "Today 10:26", duration: "02:48", disposition: "Resolved on first contact", csat: 5 },
  { id: "KX-2838", customer: "Taylor Brooks", initials: "TB", color: "green", channel: "Voice", queue: "Payment support", date: "Today 10:20", duration: "03:16", disposition: "Resolved on first contact", csat: 4 },
  { id: "KX-2837", customer: "Drew Kim", initials: "DK", color: "yellow", channel: "AI", queue: "Card services", date: "Today 10:14", duration: "01:52", disposition: "Resolved on first contact", csat: null },
  { id: "KX-2836", customer: "Priya Nair", initials: "PN", color: "yellow", channel: "WhatsApp", queue: "Card services", date: "Today 09:58", duration: "06:04", disposition: "Customer callback scheduled", csat: 3 },
  { id: "KX-2835", customer: "Tobi Adeyemi", initials: "TA", color: "green", channel: "Voice", queue: "Account access", date: "Yesterday 17:41", duration: "05:22", disposition: "Resolved with follow-up", csat: 5 },
];

const channels = ["All", "Voice", "Chat", "WhatsApp", "AI"] as const;
const channelIcon = { Voice: Phone, Chat: MessageCircle, WhatsApp: MessageCircle, AI: Sparkles } as const;

const avatarTone: Record<string, string> = {
  peach: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  blue: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  lavender: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  yellow: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
};

const channelTone: Record<string, string> = {
  Voice: "bg-brand/10 text-brand",
  Chat: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  WhatsApp: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  AI: "bg-violet-500/10 text-violet-700 dark:text-violet-400",
};

export default function HistoryPage() {
  const [channel, setChannel] = useState<(typeof channels)[number]>("All");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");

  const filtered = rows.filter((row) => {
    const matchesChannel = channel === "All" || row.channel === channel;
    const matchesQuery = !query || row.customer.toLowerCase().includes(query.toLowerCase()) || row.id.toLowerCase().includes(query.toLowerCase()) || row.queue.toLowerCase().includes(query.toLowerCase());
    return matchesChannel && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interaction history"
        description="Search and review every conversation you've handled, across all channels."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => setToast("Export queued locally — no data is downloaded in this preview.")}
          >
            <Download size={14} /> Export
          </Button>
        }
      />
      <p className="text-muted-foreground -mt-4 text-xs font-medium tracking-wide uppercase">
        Workspace · History
      </p>

      <Card className="overflow-hidden py-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <label className="relative min-w-[220px] flex-1">
            <Search size={15} className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
            <Input
              aria-label="Search history"
              className="pl-9"
              placeholder="Search customer, ID or queue"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <Tabs value={channel} onValueChange={(value) => setChannel(value as (typeof channels)[number])}>
            <TabsList>
              {channels.map((item) => (
                <TabsTrigger key={item} value={item}>
                  {item}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Button variant="ghost" size="icon-sm" aria-label="Filters">
            <Filter size={16} />
          </Button>
        </div>

        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Conversation</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Queue</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Disposition</TableHead>
                <TableHead>CSAT</TableHead>
                <TableHead className="w-8 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => {
                const Icon = channelIcon[row.channel];
                return (
                  <TableRow key={row.id} className="group">
                    <TableCell className="pl-4">
                      <Link href={`/app/interactions/${row.id}`} className="flex items-center gap-3">
                        <i className={cn("grid size-9 place-items-center rounded-full text-xs font-semibold", avatarTone[row.color])}>
                          {row.initials}
                        </i>
                        <span>
                          <b className="block font-medium">{row.customer}</b>
                          <small className="text-muted-foreground">{row.id} · {row.date}</small>
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={cn("gap-1", channelTone[row.channel])}>
                        <Icon size={12} /> {row.channel}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{row.queue}</TableCell>
                    <TableCell>
                      <span className="text-muted-foreground inline-flex items-center gap-1.5">
                        <Clock3 size={12} /> {row.duration}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">{row.disposition}</TableCell>
                    <TableCell>
                      {row.csat ? (
                        <Badge variant="secondary" className="tabular-nums">{row.csat}</Badge>
                      ) : (
                        <em className="text-muted-foreground not-italic">—</em>
                      )}
                    </TableCell>
                    <TableCell className="pr-4">
                      <Link href={`/app/interactions/${row.id}`} aria-label={`Open ${row.id}`}>
                        <ArrowUpRight size={14} className="text-muted-foreground group-hover:text-foreground" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-muted-foreground py-10 text-center">
                    No interactions match your filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="text-muted-foreground border-t py-3 text-sm">
          Showing <b className="text-foreground mx-1">{filtered.length}</b> of{" "}
          <b className="text-foreground mx-1">{rows.length}</b> · illustrative records, no customer data connected.
        </CardFooter>
      </Card>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </div>
  );
}
