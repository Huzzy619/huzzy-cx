"use client";

import {
  ArrowLeft,
  ArrowRightLeft,
  AudioLines,
  Check,
  ChevronDown,
  CircleAlert,
  Clock3,
  FileText,
  Headphones,
  MoreHorizontal,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ActionDialog, Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const transcript = [
  { speaker: "Customer", time: "10:34:08", text: "Hi, I need to move my payment date. Things are a little tight this month." },
  { speaker: "Kora · Payments", time: "10:34:16", text: "I can help with that. Before we continue, I have verified your account securely." },
  { speaker: "Customer", time: "10:34:29", text: "Thank you. I just need a little more time before the payment goes out." },
  { speaker: "Kora · Payments", time: "10:34:38", text: "I understand. I can review the available dates with you, or escalate you to a specialist with this context." },
  { speaker: "Customer", time: "10:35:02", text: "Could you show me the dates first, please?" },
];

export default function InteractionDetailPage() {
  const [activeTab, setActiveTab] = useState<"transcript" | "notes">("transcript");
  const [note, setNote] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const [dialog, setDialog] = useState<"transfer" | "disposition" | null>(null);
  const [toast, setToast] = useState("");
  const [disposition, setDisposition] = useState("Pending review");

  function confirmAction() {
    if (dialog === "transfer") setToast("Transfer preview recorded locally.");
    if (dialog === "disposition") {
      setDisposition("Payment support · Follow-up requested");
      setToast("Disposition preview saved locally.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/app/workspace/omnichannel"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft size={14} /> Back to inbox
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-normal">
            Interaction <b className="ml-1">#KX-2841</b>
          </Badge>
          <Badge variant="secondary">Preview record</Badge>
          <Button variant="ghost" size="icon-sm" aria-label="More interaction actions">
            <MoreHorizontal size={17} />
          </Button>
        </div>
      </div>

      <PageHeader
        title="Mia Chen"
        description="Inbound voice · 04:32 · Assigned to Alex Morgan"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setDialog("transfer")}>
              <ArrowRightLeft size={14} /> Transfer
            </Button>
            <Button variant="brand" size="sm" onClick={() => setDialog("disposition")}>
              <Check size={14} /> Complete review
            </Button>
          </>
        }
      />
      <div className="-mt-4 flex flex-wrap items-center gap-2">
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          Payment support · Today, 10:34 AM
        </p>
        <Badge variant="secondary" className="gap-1.5 text-amber-600">
          <i className="size-1.5 rounded-full bg-amber-500" /> Review conversation
        </Badge>
      </div>

      <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)_280px]">
        <aside className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Customer
              </CardTitle>
              <Button variant="ghost" size="icon-xs" aria-label="More customer options">
                <MoreHorizontal size={16} />
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="bg-brand/10 text-brand grid size-12 place-items-center rounded-full text-sm font-semibold">
                  MC
                </span>
                <span>
                  <b className="block font-medium">Mia Chen</b>
                  <small className="text-muted-foreground">Customer since 2021</small>
                </span>
              </div>
              <div className="flex justify-between gap-2 text-sm">
                <span className="text-muted-foreground">Customer reference</span>
                <b className="font-medium">•••• 2841</b>
              </div>
              <div className="flex justify-between gap-2 text-sm">
                <span className="text-muted-foreground">Preferred contact</span>
                <b className="font-medium">Phone</b>
              </div>
              <Link
                className="text-brand inline-flex items-center gap-1 text-sm font-semibold hover:underline"
                href="/app/customers/mia-chen"
              >
                Open customer profile <ChevronDown size={13} />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Interaction timeline
              </CardTitle>
              <Badge variant="secondary">4</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { icon: Phone, title: "Call connected", meta: "10:34:08 · Inbound", tone: "bg-emerald-500/10 text-emerald-600" },
                { icon: ShieldCheck, title: "Identity verified", meta: "10:34:18 · Secure check", tone: "bg-emerald-500/10 text-emerald-600" },
                { icon: Sparkles, title: "Payment support intent", meta: "10:34:21 · Kora · Payments", tone: "bg-brand/10 text-brand" },
                { icon: Clock3, title: "Agent review", meta: "In progress · Alex Morgan", tone: "bg-amber-500/10 text-amber-600" },
              ].map((entry) => {
                const Icon = entry.icon;
                return (
                  <div className="flex gap-3" key={entry.title}>
                    <i className={cn("grid size-7 shrink-0 place-items-center rounded-full", entry.tone)}>
                      <Icon size={12} />
                    </i>
                    <span>
                      <b className="block text-sm font-medium">{entry.title}</b>
                      <small className="text-muted-foreground">{entry.meta}</small>
                    </span>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Queue context
              </CardTitle>
              <Badge variant="secondary" className="gap-1.5 text-emerald-600">
                <i className="size-1.5 rounded-full bg-emerald-500" /> Live preview
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Queue</span>
                <b className="font-medium">Payment support</b>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Wait before answer</span>
                <b className="font-medium">00:18</b>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Service level</span>
                <b className="font-medium text-emerald-600">Within target</b>
              </div>
            </CardContent>
          </Card>
        </aside>

        <section className="space-y-4">
          <Card className="py-0">
            <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
              <span className="bg-brand/10 text-brand grid size-9 place-items-center rounded-lg">
                <AudioLines size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block font-medium">Voice interaction</b>
                <small className="text-muted-foreground">Call ended · recording unavailable in preview</small>
              </span>
              <Badge variant="outline" className="gap-1.5">
                <Clock3 size={13} /> 04:32
              </Badge>
              <Button variant="outline" size="sm">
                <Headphones size={14} /> Device status
              </Button>
            </div>

            <Tabs
              value={activeTab}
              onValueChange={(value) => setActiveTab(value as "transcript" | "notes")}
              className="gap-0"
            >
              <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2">
                <TabsList>
                  <TabsTrigger value="transcript" className="gap-1.5">
                    <AudioLines size={14} /> Transcript
                    <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px]">05</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="notes" className="gap-1.5">
                    <FileText size={14} /> Notes
                  </TabsTrigger>
                </TabsList>
                <Badge variant="outline" className="ml-auto text-[10px] tracking-wide uppercase">
                  Illustrative
                </Badge>
              </div>

              <TabsContent value="transcript" className="space-y-4 p-4">
                <div className="bg-sky-500/5 flex gap-2 rounded-lg border border-sky-500/20 px-3 py-2 text-sm">
                  <ShieldCheck size={14} className="mt-0.5 shrink-0 text-sky-600" />
                  <span>Identity check passed before account-specific support was discussed.</span>
                </div>
                {transcript.map((line, index) => (
                  <div
                    className={cn(
                      "flex gap-3 rounded-xl border px-3 py-2.5",
                      line.speaker === "Customer"
                        ? "border-border bg-muted/30"
                        : "border-brand/20 bg-brand/5",
                    )}
                    key={line.time}
                  >
                    <span className="text-muted-foreground shrink-0 font-mono text-[11px]">{line.time}</span>
                    <div className="min-w-0">
                      <b className="text-sm font-semibold">{line.speaker}</b>
                      <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{line.text}</p>
                      {index === 3 && (
                        <Badge variant="secondary" className="mt-2 gap-1 text-emerald-600">
                          <Check size={12} /> Approved knowledge · Payment date options
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
                <div className="text-muted-foreground py-2 text-center text-xs tracking-wide uppercase">
                  End of available preview transcript
                </div>
              </TabsContent>

              <TabsContent value="notes" className="space-y-4 p-4">
                <div className="flex gap-3 rounded-xl border border-border px-3 py-3">
                  <span className="bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold">
                    AM
                  </span>
                  <div>
                    <b className="text-sm font-medium">
                      Alex Morgan <small className="text-muted-foreground font-normal">· Just now</small>
                    </b>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {savedNote || "No notes have been added to this interaction yet."}
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="interaction-note">Add an internal note</Label>
                  <Textarea
                    id="interaction-note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Write a note for your team…"
                    rows={4}
                  />
                </div>
                <Button
                  variant="brand"
                  size="sm"
                  onClick={() => {
                    if (!note.trim()) return;
                    setSavedNote(note.trim());
                    setNote("");
                    setToast("Note saved in this preview session.");
                  }}
                >
                  <Send size={13} /> Save note
                </Button>
              </TabsContent>
            </Tabs>
          </Card>

          <Card className="border-brand/20 bg-brand/5">
            <CardContent className="space-y-3 pt-6">
              <div className="flex flex-wrap items-start gap-3">
                <span className="bg-brand/15 text-brand grid size-8 place-items-center rounded-lg">
                  <Sparkles size={14} />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block font-medium">Conversation summary</b>
                  <small className="text-muted-foreground">AI-assisted draft · review before saving</small>
                </span>
                <Badge variant="secondary" className="gap-1 text-amber-600">
                  <CircleAlert size={12} /> Needs review
                </Badge>
              </div>
              <p className="text-sm leading-relaxed">
                Customer asked to move an upcoming payment date. Identity check completed. Approved payment date information was offered and customer requested to review available options.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveTab("notes");
                  setNote("Reviewed summary: ");
                }}
              >
                Review summary <ChevronDown size={13} />
              </Button>
            </CardContent>
          </Card>

          <Card className="py-0">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span>
                <b className="block font-medium">Disposition</b>
                <small className="text-muted-foreground">{disposition}</small>
              </span>
              <Button variant="outline" size="sm" onClick={() => setDialog("disposition")}>
                Set disposition <ChevronDown size={13} />
              </Button>
            </div>
          </Card>
        </section>

        <aside className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Verified customer facts
              </CardTitle>
              <Badge variant="secondary" className="gap-1">
                <ShieldCheck size={12} /> Verified
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <CardDescription>Only information needed for this interaction.</CardDescription>
              {[
                ["Identity", "Confirmed", true],
                ["Payment schedule", "Monthly", false],
                ["Next scheduled date", "•• Oct 18", false],
              ].map(([label, value, check]) => (
                <div className="flex justify-between gap-2 text-sm" key={String(label)}>
                  <span className="text-muted-foreground">{label}</span>
                  <b className="inline-flex items-center gap-1 font-medium">
                    {check ? <Check size={12} className="text-emerald-600" /> : null}
                    {value}
                  </b>
                </div>
              ))}
              <div className="text-muted-foreground flex items-center gap-1.5 border-t border-border pt-3 text-xs">
                <ShieldCheck size={13} /> Masked preview information
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Knowledge used
              </CardTitle>
              <Badge variant="secondary" className="gap-1 text-emerald-600">
                <Check size={12} /> Approved
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
                <span className="bg-muted grid size-8 place-items-center rounded-lg">
                  <FileText size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <b className="block text-sm font-medium">Payment date options</b>
                  <small className="text-muted-foreground">Support guidance · Rev 4.2</small>
                </div>
                <ChevronDown size={13} className="text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">
                Policy summary was surfaced as an aid. Confirm current eligibility and policy in your organisation&apos;s source systems.
              </p>
            </CardContent>
          </Card>

          <Card className="border-brand/20 bg-brand/5">
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Assistance
              </CardTitle>
              <Sparkles size={14} className="text-brand" />
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm">Would you like to connect Mia with a payment support specialist?</p>
              <Button variant="brand-outline" className="w-full" onClick={() => setDialog("transfer")}>
                <UserRound size={14} /> Prepare a transfer <ArrowRightLeft size={13} />
              </Button>
            </CardContent>
          </Card>

          <div className="text-muted-foreground flex gap-2 text-xs">
            <ShieldCheck size={13} className="mt-0.5 shrink-0" />
            <span>Details are illustrative. No live account or recording data is shown.</span>
          </div>
        </aside>
      </div>

      <ActionDialog
        open={dialog === "transfer"}
        title="Prepare transfer for Mia Chen?"
        description="This preview action would route interaction KX-2841 to the Payment support specialist queue."
        consequence="A specialist would receive the conversation summary, verification status, and interaction timeline. The customer may experience a short hold."
        confirmLabel="Confirm transfer"
        onConfirm={confirmAction}
        onClose={() => setDialog(null)}
      />
      <ActionDialog
        open={dialog === "disposition"}
        title="Complete review for Mia Chen?"
        description="This preview action would save a disposition to interaction KX-2841."
        consequence="The interaction would be marked as reviewed with “Payment support · Follow-up requested”. No account or payment changes would be made."
        confirmLabel="Save disposition"
        onConfirm={confirmAction}
        onClose={() => setDialog(null)}
      />
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </div>
  );
}
