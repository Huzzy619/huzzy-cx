"use client";

import {
  ArrowLeft,
  AudioLines,
  Check,
  CircleAlert,
  Play,
  ShieldCheck,
  Square,
  Volume2,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { ActionDialog, Toast } from "@/components/action-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { voiceAgents } from "@/lib/designer-data";
import { cn } from "@/lib/utils";

const voices = ["Amara · Warm", "Kwame · Calm", "Nia · Bright", "Sipho · Clear"];
const tabs = ["Persona", "Prompt & guardrails", "Tools", "Voice preview"] as const;

export default function VoiceAgentEditorPage() {
  const params = useParams<{ id: string }>();
  const base = voiceAgents.find((agent) => agent.id === params.id) ?? voiceAgents[0];
  const [tab, setTab] = useState<(typeof tabs)[number]>("Persona");
  const [name, setName] = useState(base.name);
  const [tone, setTone] = useState(base.tone);
  const [voice, setVoice] = useState(base.voice);
  const [greeting, setGreeting] = useState(base.greeting);
  const [prompt, setPrompt] = useState(base.systemPrompt);
  const [guardrails, setGuardrails] = useState(base.guardrails);
  const [tools, setTools] = useState(base.tools);
  const [toast, setToast] = useState("");
  const [publishOpen, setPublishOpen] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (!speaking) return;
    const timer = window.setTimeout(() => setSpeaking(false), 3200);
    return () => window.clearTimeout(timer);
  }, [speaking]);

  function toggleTool(index: number) {
    setTools((current) =>
      current.map((tool, i) => (i === index ? { ...tool, enabled: !tool.enabled } : tool)),
    );
  }

  return (
    <main className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 mb-2 w-fit" asChild>
          <Link href="/app/designer/voice-agents">
            <ArrowLeft size={14} /> Voice agents
          </Link>
        </Button>
        <PageHeader
          className="mb-0"
          title={name}
          description={`${base.role} · local draft`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => setToast("Draft saved in this browser session only.")}
              >
                Save draft
              </Button>
              <Button onClick={() => setPublishOpen(true)}>Publish agent</Button>
            </div>
          }
        />
        <p className="text-muted-foreground mt-1 text-xs tracking-wide uppercase">
          Voice agent · {base.id.toUpperCase()}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <Card className="gap-0 overflow-hidden py-0">
          <Tabs value={tab} onValueChange={(v) => setTab(v as (typeof tabs)[number])}>
            <div className="border-b px-4 py-3">
              <TabsList className="h-auto flex-wrap">
                {tabs.map((item) => (
                  <TabsTrigger key={item} value={item}>
                    {item}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <CardContent className="p-6">
              <TabsContent value="Persona" className="mt-0 space-y-4">
                <Field label="Agent name">
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label="Role description">
                  <Input value={base.role} readOnly />
                </Field>
                <Field label="Tone">
                  <Input value={tone} onChange={(e) => setTone(e.target.value)} />
                </Field>
                <Field label="Voice">
                  <Select value={voice} onValueChange={setVoice}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {voices.map((item) => (
                        <SelectItem key={item} value={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </TabsContent>

              <TabsContent value="Prompt & guardrails" className="mt-0 space-y-4">
                <Field label="Greeting">
                  <Textarea
                    rows={2}
                    value={greeting}
                    onChange={(e) => setGreeting(e.target.value)}
                  />
                </Field>
                <Field label="System prompt">
                  <Textarea rows={6} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
                </Field>
                <div className="space-y-3">
                  <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
                    <ShieldCheck size={13} /> Guardrails
                  </p>
                  {guardrails.map((rule, index) => (
                    <div key={rule} className="flex items-center gap-2">
                      <span className="grid size-6 shrink-0 place-items-center rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                        <Check size={12} />
                      </span>
                      <Input
                        value={rule}
                        onChange={(e) =>
                          setGuardrails((current) =>
                            current.map((item, i) => (i === index ? e.target.value : item)),
                          )
                        }
                      />
                    </div>
                  ))}
                  <div className="text-muted-foreground flex items-center gap-2 rounded-lg border px-3 py-2 text-xs">
                    <CircleAlert size={12} className="shrink-0" />
                    Some platform guardrails are locked and cannot be disabled.
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="Tools" className="mt-0 space-y-3">
                {tools.map((tool, index) => (
                  <div
                    key={tool.name}
                    className="flex items-center gap-3 rounded-xl border px-3 py-3"
                  >
                    <span className="bg-muted text-muted-foreground grid size-8 shrink-0 place-items-center rounded-lg">
                      <Wrench size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{tool.name}</p>
                      <p className="text-muted-foreground text-xs">{tool.description}</p>
                    </div>
                    <Switch
                      checked={tool.enabled}
                      onCheckedChange={() => toggleTool(index)}
                      aria-label={`Toggle ${tool.name}`}
                    />
                  </div>
                ))}
                <div className="text-muted-foreground flex items-start gap-2 rounded-lg border px-3 py-2 text-xs">
                  <ShieldCheck size={13} className="mt-0.5 shrink-0" />
                  Tools run through approved scopes. Unrestricted access is never granted to a voice
                  agent.
                </div>
              </TabsContent>

              <TabsContent value="Voice preview" className="mt-0 space-y-5">
                <div
                  className={cn(
                    "bg-muted/40 flex h-16 items-end justify-center gap-0.5 rounded-xl border px-4 py-3",
                    speaking && "border-brand/40",
                  )}
                >
                  {Array.from({ length: 28 }).map((_, index) => (
                    <i
                      key={index}
                      className={cn(
                        "bg-brand/50 w-1 rounded-full",
                        speaking ? "animate-pulse" : "opacity-40",
                      )}
                      style={{
                        height: `${20 + ((index * 17) % 40)}%`,
                        animationDelay: `${index * 0.05}s`,
                      }}
                    />
                  ))}
                </div>
                <p className="text-muted-foreground text-center text-sm leading-relaxed">
                  {speaking
                    ? greeting
                    : "Press preview to hear the configured greeting read aloud in this preview voice."}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button onClick={() => setSpeaking(!speaking)}>
                    {speaking ? (
                      <>
                        <Square size={13} /> Stop
                      </>
                    ) : (
                      <>
                        <Play size={13} /> Preview greeting
                      </>
                    )}
                  </Button>
                  <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                    <Volume2 size={13} /> {voice}
                  </span>
                </div>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {(
                [
                  [
                    "Status",
                    <Badge
                      key="status"
                      variant="outline"
                      className={
                        base.status === "Live"
                          ? "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                          : "border-violet-300 bg-violet-500/10 text-violet-800 dark:text-violet-300"
                      }
                    >
                      {base.status}
                    </Badge>,
                  ],
                  ["Voice", voice],
                  ["Tone", tone],
                  [
                    "Tools enabled",
                    `${tools.filter((t) => t.enabled).length} / ${tools.length}`,
                  ],
                  ["Guardrails", `${guardrails.length} active`],
                ] as const
              ).map(([label, value]) => (
                <div className="flex items-center justify-between gap-3" key={label}>
                  <span className="text-muted-foreground">{label}</span>
                  <span className="text-right font-medium">{value}</span>
                </div>
              ))}
              <div className="text-muted-foreground flex items-start gap-2 border-t pt-3 text-xs">
                <AudioLines size={13} className="mt-0.5 shrink-0" />
                Changes are local to this preview and are not persisted.
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      <ActionDialog
        open={publishOpen}
        title={`Publish ${name}?`}
        description="This would make the voice agent available to live inbound queues."
        consequence="New calls may be answered by this agent. Existing behaviour is unchanged until the publish completes. Backend validation has not run in this preview."
        confirmLabel="Publish agent"
        onConfirm={() => setToast("Publish preview confirmed. No voice agent was published.")}
        onClose={() => setPublishOpen(false)}
      />
      {toast ? <Toast message={toast} onDismiss={() => setToast("")} /> : null}
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
