"use client";

import {
  ArrowDownLeft,
  BadgeCheck,
  Clock3,
  Filter,
  Mail,
  MessageCircle,
  Phone,
  PhoneCall,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AgentControls } from "@/components/agent-controls";
import { Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";
import { offerCustomer, whatsappThreads } from "@/lib/workspace-data";
import { useInteractionStore } from "@/stores/interaction";
import { usePresenceStore } from "@/stores/presence";

const voiceQueue = [
  { id: "v-1", name: "Mia Chen", initials: "MC", color: "peach", queue: "Payment support", waited: 18, intent: "Move upcoming payment date" },
  { id: "v-2", name: "Priya Nair", initials: "PN", color: "yellow", queue: "Card services", waited: 44, intent: "Report a lost card" },
  { id: "v-3", name: "Tobi Adeyemi", initials: "TA", color: "green", queue: "Account access", waited: 12, intent: "Reset online banking password" },
];

const filterTabs = [
  { id: "all", label: "All conversations" },
  { id: "voice", label: "Voice waiting" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "mine", label: "Assigned to me" },
] as const;

type FilterId = (typeof filterTabs)[number]["id"];

const avatarTone: Record<string, string> = {
  peach: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  blue: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  lavender: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  yellow: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
};

export default function OmnichannelPage() {
  const { call, callSeconds, screenPop, activeWhatsAppIds, selectedChatId, openWhatsAppTab, closeWhatsAppTab, selectChat } = useInteractionStore();
  const setPresence = usePresenceStore((s) => s.setPresence);
  const ringOffer = useInteractionStore((s) => s.ringOffer);
  const [filter, setFilter] = useState<FilterId>("all");
  const [selectedVoiceId, setSelectedVoiceId] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const showVoice = filter === "all" || filter === "voice" || filter === "mine";
  const showWhatsApp = filter === "all" || filter === "whatsapp" || filter === "mine";

  const selectedThread = useMemo(() => whatsappThreads.find((thread) => thread.id === selectedChatId) ?? null, [selectedChatId]);
  const selectedVoice = voiceQueue.find((item) => item.id === selectedVoiceId) ?? null;

  const context = call && screenPop
    ? { customer: screenPop.customer, initials: screenPop.initials, phone: screenPop.phone, kyc: screenPop.kyc, verification: screenPop.verification, intent: screenPop.intent, details: screenPop.details, reference: screenPop.reference, status: screenPop.status, tags: offerCustomer.tags, history: offerCustomer.history }
    : selectedVoice
      ? { customer: selectedVoice.name, initials: selectedVoice.initials, phone: "+44 7700 900 000", kyc: "Awaiting verification", verification: "Pending" as const, intent: selectedVoice.intent, details: `${selectedVoice.queue} · waiting ${selectedVoice.waited}s. Verify identity before sharing account detail.`, reference: "Pending offer", status: "Queueing", tags: [selectedVoice.queue], history: offerCustomer.history }
      : selectedThread
        ? { customer: selectedThread.name, initials: selectedThread.initials, phone: "+44 7700 900 000", kyc: "Not verified in chat", verification: "Pending" as const, intent: selectedThread.preview, details: "Digital conversation in progress. No voice session attached.", reference: "WhatsApp", status: "Active chat", tags: ["Digital"], history: offerCustomer.history }
        : null;

  useEffect(() => {
    if (call) setSelectedVoiceId(null);
  }, [call]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Escalation desk"
        description="Take over when AI agents escalate—voice and WhatsApp with full prior context."
        actions={<AgentControls />}
      />
      <p className="text-muted-foreground -mt-4 text-xs font-medium tracking-wide uppercase">
        Escalation · Human takeover desktop
      </p>

      <div className="grid min-h-[640px] gap-4 xl:grid-cols-[300px_minmax(0,1fr)_280px]">
        <Card className="flex flex-col overflow-hidden py-0">
          <div className="flex items-center gap-2 border-b border-border p-3">
            <label className="relative min-w-0 flex-1">
              <Search size={14} className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2" />
              <Input aria-label="Search conversations" className="h-8 pl-8" placeholder="Search conversations" />
            </label>
            <Button variant="ghost" size="icon-sm" aria-label="Sort and filter">
              <Filter size={15} />
            </Button>
          </div>
          <div className="border-b border-border px-2 py-2">
            <Tabs value={filter} onValueChange={(value) => setFilter(value as FilterId)}>
              <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-transparent p-0">
                {filterTabs.map((tab) => (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    className="data-[state=active]:bg-brand/10 data-[state=active]:text-brand h-7 rounded-md px-2 text-xs"
                  >
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {showVoice && voiceQueue.map((item) => (
              <button
                type="button"
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors",
                  selectedVoiceId === item.id ? "bg-brand/10" : "hover:bg-muted/60",
                )}
                key={item.id}
                onClick={() => {
                  setSelectedVoiceId(item.id);
                  selectChat(null);
                }}
              >
                <i className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold", avatarTone[item.color])}>
                  {item.initials}
                </i>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <b className="truncate text-sm font-medium">{item.name}</b>
                    <em className="text-muted-foreground text-xs not-italic tabular-nums">{item.waited}s</em>
                  </span>
                  <span className="text-muted-foreground mt-0.5 block truncate text-xs">{item.intent}</span>
                  <span className="text-muted-foreground mt-1 inline-flex items-center gap-1 text-[11px]">
                    <Phone size={11} /> {item.queue}
                  </span>
                </span>
              </button>
            ))}
            {showWhatsApp && whatsappThreads.map((thread) => (
              <button
                type="button"
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors",
                  selectedChatId === thread.id ? "bg-brand/10" : "hover:bg-muted/60",
                )}
                key={thread.id}
                onClick={() => openWhatsAppTab(thread)}
              >
                <i className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold", avatarTone[thread.color])}>
                  {thread.initials}
                </i>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <b className="truncate text-sm font-medium">{thread.name}</b>
                    <em className="text-muted-foreground text-xs not-italic tabular-nums">{thread.waitingSeconds}s</em>
                  </span>
                  <span className="text-muted-foreground mt-0.5 block truncate text-xs">{thread.preview}</span>
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-emerald-600">
                    <MessageCircle size={11} /> WhatsApp
                  </span>
                </span>
              </button>
            ))}
          </div>
          <div className="text-muted-foreground border-t border-border px-3 py-2 text-xs">
            Illustrative queue · no live routing connected.
          </div>
        </Card>

        <Card className="flex flex-col overflow-hidden py-0">
          {(call || activeWhatsAppIds.length > 0) && (
            <div className="flex flex-wrap gap-1 border-b border-border px-2 py-2">
              {call && (
                <span className="bg-brand/10 text-brand inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold">
                  <PhoneCall size={12} /> {call.customer}
                </span>
              )}
              {activeWhatsAppIds.map((id) => {
                const thread = whatsappThreads.find((item) => item.id === id);
                if (!thread) return null;
                return (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs",
                      selectedChatId === id
                        ? "border-brand/40 bg-brand/10 text-brand"
                        : "border-border",
                    )}
                    key={id}
                  >
                    <button type="button" className="inline-flex items-center gap-1.5 px-1 py-0.5 font-medium" onClick={() => selectChat(id)}>
                      <MessageCircle size={12} /> {thread.name}
                    </button>
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-foreground rounded p-0.5"
                      aria-label={`Close ${thread.name}`}
                      onClick={() => closeWhatsAppTab(id)}
                    >
                      <X size={11} />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          {call ? (
            <div className="flex flex-1 flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                <Badge variant="secondary" className="gap-1.5 text-brand">
                  <PhoneCall size={13} /> Live voice · {formatClock(callSeconds)}
                </Badge>
                <span className="text-muted-foreground text-xs">Speech-to-text running in the audio dock</span>
              </div>
              <div className="flex-1 space-y-4 p-6">
                <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">Screen pop</p>
                <h2 className="text-2xl font-semibold tracking-tight">{call.customer}</h2>
                <p className="text-muted-foreground">{screenPop?.intent}</p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="gap-1.5">
                    <ShieldCheck size={13} /> Identity {screenPop?.verification}
                  </Badge>
                  <Badge variant="outline" className="gap-1.5">
                    <Clock3 size={13} /> {call.queue}
                  </Badge>
                  <Badge variant="outline" className="gap-1.5">
                    <BadgeCheck size={13} /> {screenPop?.kyc}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed">{screenPop?.details}</p>
              </div>
              <div className="text-muted-foreground border-t border-border px-4 py-3 text-xs">
                The audio dock at the bottom of the screen persists as you move between routes.
              </div>
            </div>
          ) : selectedThread ? (
            <div className="flex flex-1 flex-col">
              <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                <i className={cn("grid size-9 place-items-center rounded-full text-xs font-semibold", avatarTone[selectedThread.color])}>
                  {selectedThread.initials}
                </i>
                <div className="min-w-0 flex-1">
                  <b className="block font-medium">{selectedThread.name}</b>
                  <small className="text-muted-foreground inline-flex items-center gap-1.5">
                    WhatsApp · <i className="size-1.5 rounded-full bg-emerald-500" /> active
                  </small>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Close conversation"
                  onClick={() => closeWhatsAppTab(selectedThread.id)}
                >
                  <X size={15} />
                </Button>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {selectedThread.messages.map((message, index) => (
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm",
                      message.from === "agent"
                        ? "bg-brand/10 text-foreground ml-auto"
                        : "bg-muted mr-auto",
                    )}
                    key={index}
                  >
                    <p>{message.text}</p>
                    <small className="text-muted-foreground mt-1 block text-[11px]">{message.time}</small>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 border-t border-border p-3">
                <Input aria-label="Message" placeholder="Type a reply…" className="flex-1" />
                <Button
                  variant="brand"
                  size="icon-sm"
                  aria-label="Send message"
                  onClick={() => setToast("Message queued locally in this preview.")}
                >
                  <Send size={15} />
                </Button>
              </div>
              <div className="text-muted-foreground px-4 pb-3 text-xs">
                Open WhatsApp tabs stay active while you handle voice. Switch anytime.
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <span className="bg-muted text-muted-foreground grid size-14 place-items-center rounded-2xl">
                <MessageCircle size={22} />
              </span>
              <h2 className="text-lg font-semibold">No conversation open</h2>
              <p className="text-muted-foreground max-w-sm text-sm">
                Select a WhatsApp thread or a waiting caller to open the workspace. Accepting a voice offer connects the persistent audio dock.
              </p>
              {selectedVoice && (
                <Button
                  variant="brand"
                  size="sm"
                  className="mt-2"
                  onClick={() => {
                    setPresence("ringing");
                    ringOffer({
                      id: "offer-live",
                      queue: selectedVoice.queue,
                      customer: selectedVoice.name,
                      initials: selectedVoice.initials,
                      waitedSeconds: selectedVoice.waited,
                    });
                  }}
                >
                  <Phone size={14} /> Ring this caller to me
                </Button>
              )}
            </div>
          )}
        </Card>

        <Card className="overflow-hidden py-0">
          <div className="text-muted-foreground flex items-center gap-2 border-b border-border px-4 py-3 text-xs font-semibold tracking-wide uppercase">
            <UserRound size={14} /> Customer 360
          </div>
          {context ? (
            <CardContent className="space-y-4 pt-4">
              <div className="flex items-center gap-3">
                <i className={cn("grid size-11 place-items-center rounded-full text-xs font-semibold", avatarTone.peach)}>
                  {context.initials}
                </i>
                <div>
                  <b className="block font-medium">{context.customer}</b>
                  <small className="text-muted-foreground block">{context.phone}</small>
                  <Badge variant="secondary" className="mt-1 gap-1">
                    <BadgeCheck size={12} /> {context.status}
                  </Badge>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge
                  variant="secondary"
                  className={cn(
                    context.verification.toLowerCase() === "verified"
                      ? "text-emerald-600"
                      : "text-amber-600",
                  )}
                >
                  {context.verification}
                </Badge>
                <span className="text-muted-foreground">{context.kyc}</span>
              </div>
              <div>
                <p className="text-muted-foreground mb-1 text-xs font-semibold tracking-wide uppercase">Intent</p>
                <b className="block text-sm font-medium">{context.intent}</b>
                <span className="text-muted-foreground mt-1 block text-sm">{context.details}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {context.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="gap-1">
                    <Tag size={11} /> {tag}
                  </Badge>
                ))}
              </div>
              <div>
                <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wide uppercase">Recent activity</p>
                <div className="space-y-2">
                  {context.history.map((item, index) => (
                    <div className="flex gap-2.5" key={index}>
                      <span className="bg-muted text-muted-foreground grid size-7 shrink-0 place-items-center rounded-lg">
                        {item.channel === "Voice" ? <Phone size={12} /> : item.channel === "Email" ? <Mail size={12} /> : <MessageCircle size={12} />}
                      </span>
                      <span>
                        <b className="block text-sm font-medium">{item.summary}</b>
                        <small className="text-muted-foreground">
                          {item.time} · {item.channel}
                        </small>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-brand/5 text-muted-foreground flex gap-2 rounded-lg border border-brand/20 px-3 py-2 text-sm">
                <Sparkles size={13} className="text-brand mt-0.5 shrink-0" />
                {context.reference}
              </div>
            </CardContent>
          ) : (
            <div className="text-muted-foreground flex flex-col items-center gap-3 p-8 text-center text-sm">
              <ArrowDownLeft size={18} />
              <p>Customer context appears here on screen pop or when a conversation is selected.</p>
            </div>
          )}
        </Card>
      </div>

      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </div>
  );
}
