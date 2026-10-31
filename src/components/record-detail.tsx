import { ArrowLeft, ArrowUpRight, Check, CircleAlert, Clock3, Headphones, MoreHorizontal, ShieldCheck, Users, Workflow } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { RecordControls } from "@/components/record-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface RecordDetailConfig {
  title: string;
  eyebrow: string;
  subtitle: string;
  back: string;
  metrics: [string, string][];
  events: [string, string, string][];
}

export const recordDetails: Record<string, RecordDetailConfig> = {
  queues: { title: "Payment support", eyebrow: "QUEUE DETAIL", subtitle: "Queue configuration and current operational context.", back: "/app/supervisor/queues", metrics: [["Waiting", "03"], ["Available agents", "8 / 10"], ["Service level", "92%"], ["Oldest wait", "00:42"]], events: [["Queue health", "Within service target", "Live preview"], ["Available team", "Eight of ten agents ready", "Just now"], ["Routing policy", "Payment support · Rev 4.2", "Current"]] },
  "voice-agents": { title: "Kora · Payments", eyebrow: "VOICE AGENT", subtitle: "Review the current conversational experience and version history.", back: "/app/designer/voice-agents", metrics: [["Current version", "v1.8"], ["State", "Published"], ["Evaluation", "Passed"], ["Updated", "Oct 10"]], events: [["v1.8 · Published", "Payment support greeting and approved knowledge", "Oct 10 · A. Morgan"], ["v1.7 · Published", "Updated escalation description", "Oct 03 · J. Park"], ["v1.6 · Rolled back", "Earlier draft version", "Sep 27 · A. Morgan"]] },
  workflows: { title: "Payment date support", eyebrow: "WORKFLOW DESIGNER", subtitle: "Draft, validate, and review workflow changes.", back: "/app/designer/workflows", metrics: [["Draft version", "v2.5"], ["Last published", "v2.4"], ["Preview checks", "Not run"], ["Last updated", "Just now"]], events: [] },
  campaigns: { title: "Payment follow-up", eyebrow: "CAMPAIGN DETAIL", subtitle: "Review audience, delivery status, and outcomes.", back: "/app/designer/campaigns", metrics: [["Audience", "1,240"], ["Attempted", "842"], ["Reached", "618"], ["Suppressed", "26"]], events: [["Campaign started", "Approved payment follow-up audience", "09:00 AM"], ["Attempt 842", "Illustrative outbound activity", "Just now"], ["Suppression applied", "26 records excluded in this preview", "Today"]] },
  "financial-actions": { title: "Payment arrangement request", eyebrow: "FINANCIAL ACTION · FA-1092", subtitle: "Evidence and decision history for a sensitive customer action.", back: "/app/supervisor/approvals", metrics: [["Requested action", "Payment arrangement"], ["Identity status", "Verified"], ["Policy version", "Rev 4.2"], ["Execution state", "Not executed"]], events: [["Request created", "Payment support · KX-2841", "10:38 AM"], ["Evidence attached", "Identity verification recorded", "10:38 AM"], ["Decision required", "Assigned to authorised approver", "Pending"]] },
};

function overviewRows(section: string): [string, string][] {
  if (section === "financial-actions") {
    return [
      ["Customer", "Mia Chen · •••• 2841"],
      ["Identity check", "Passed · 10:34 AM"],
      ["Requested change", "Payment date arrangement"],
      ["Policy reference", "Payment support · Rev 4.2"],
      ["Separation of duties", "Approver must differ from requester"],
      ["External execution", "Not started · requires authorised system"],
    ];
  }
  if (section === "campaigns") {
    return [
      ["Audience", "Approved customers · illustrative"],
      ["Channel", "Outbound voice · preview only"],
      ["Schedule", "Weekdays · 09:00–17:00"],
      ["Suppression", "26 records excluded (illustrative)"],
      ["Current state", "Active · local preview"],
    ];
  }
  if (section === "voice-agents") {
    return [
      ["Greeting", "Draft reviewed greeting · preview"],
      ["Language", "English (UK)"],
      ["Escalation", "Payment support specialist"],
      ["Recording policy", "Controlled by deployment configuration"],
      ["Credentials", "Never exposed in the UI"],
    ];
  }
  return [
    ["Queue", "Payment support"],
    ["Policy version", "Approved support policy · Rev 4.2"],
    ["Workspace", "Northstar Financial"],
    ["State", "Illustrative preview"],
    ["Last reviewed", "Today · 10:38 AM"],
  ];
}

function overviewTitle(section: string) {
  if (section === "financial-actions") return "Evidence & policy context";
  if (section === "campaigns") return "Audience & delivery";
  if (section === "voice-agents") return "Configuration overview";
  return "Operational overview";
}

function historyTitle(section: string) {
  if (section === "financial-actions") return "Decision history";
  if (section === "voice-agents") return "Version history";
  return "Recent activity";
}

export function RecordDetail({ section, id }: { section: string; id: string }) {
  const detail = recordDetails[section];
  if (!detail) notFound();

  const backLabel = detail.back.split("/").at(-1)?.replace(/-/g, " ");

  return (
    <div className="space-y-6">
      <Link
        href={detail.back}
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm"
      >
        <ArrowLeft size={14} /> Back to {backLabel}
      </Link>

      <PageHeader
        title={detail.title}
        description={`${detail.subtitle} ID: ${id}`}
        actions={
          <Button variant="ghost" size="icon-sm" aria-label="More record options">
            <MoreHorizontal size={18} />
          </Button>
        }
      />
      <p className="text-muted-foreground -mt-4 text-xs font-medium tracking-wide uppercase">
        {detail.eyebrow} · Preview record
      </p>

      <div className="bg-sky-500/5 text-muted-foreground flex gap-2 rounded-xl border border-sky-500/20 px-4 py-3 text-sm">
        <ShieldCheck size={14} className="mt-0.5 shrink-0 text-sky-600" />
        Illustrative record only. Changes and decisions are not sent to a backend.
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {detail.metrics.map(([label, value]) => (
          <Card key={label} className="gap-1 py-4 shadow-sm">
            <CardContent>
              <span className="text-muted-foreground text-sm">{label}</span>
              <b className="mt-1 block text-xl font-semibold tracking-tight">{value}</b>
            </CardContent>
          </Card>
        ))}
      </div>

      {section === "financial-actions" && (
        <div className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          <CircleAlert size={16} className="mt-0.5 shrink-0" />
          <span>
            <b>Before any decision:</b> verify customer identity, evidence, policy limits, and separation-of-duties requirements in your authorised systems.
          </span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.9fr)]">
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>{overviewTitle(section)}</CardTitle>
              <CardDescription>
                Relevant context for this {detail.eyebrow.toLowerCase()}
              </CardDescription>
            </div>
            <Badge variant="secondary" className="gap-1">
              <ShieldCheck size={12} /> Preview
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {overviewRows(section).map(([label, value]) => (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm" key={label}>
                <span className="text-muted-foreground">{label}</span>
                <b className="font-medium">{value}</b>
              </div>
            ))}

            {section === "voice-agents" && (
              <>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/app/designer/workflows/payment-date-support">
                      <Workflow size={13} /> Related workflow <ArrowUpRight size={12} />
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm">
                    <Headphones size={13} /> Test call preview
                  </Button>
                </div>
                <div className="space-y-3 border-t border-border pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="greeting-preview">Greeting preview</Label>
                    <Input id="greeting-preview" defaultValue="Hello, how can I help you today?" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="language">Approved support language</Label>
                    <select
                      id="language"
                      defaultValue="en-GB"
                      className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm shadow-xs outline-none"
                    >
                      <option value="en-GB">English (UK)</option>
                      <option value="en-US">English (US)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="escalation">Escalation route</Label>
                    <select
                      id="escalation"
                      defaultValue="payment-support"
                      className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm shadow-xs outline-none"
                    >
                      <option value="payment-support">Payment support specialist</option>
                      <option value="general-support">General support</option>
                    </select>
                  </div>
                  <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                    <ShieldCheck size={13} /> Provider credentials and model keys are not editable or exposed in this interface.
                  </p>
                </div>
              </>
            )}

            {section === "campaigns" && (
              <div className="pt-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href="/app/workspace/omnichannel">
                    <Users size={13} /> View related interactions <ArrowUpRight size={12} />
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{historyTitle(section)}</CardTitle>
            <CardDescription>Recorded events shown for illustration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {detail.events.map(([title, description, time]) => (
                <div className="flex gap-3" key={title}>
                  <span className="bg-emerald-500/10 text-emerald-600 grid size-7 shrink-0 place-items-center rounded-full">
                    <Check size={12} />
                  </span>
                  <div>
                    <b className="block text-sm font-medium">{title}</b>
                    <p className="text-muted-foreground text-sm">{description}</p>
                    <small className="text-muted-foreground mt-1 inline-flex items-center gap-1">
                      <Clock3 size={11} /> {time}
                    </small>
                  </div>
                </div>
              ))}
              {detail.events.length === 0 && (
                <p className="text-muted-foreground text-sm">No events recorded in this preview.</p>
              )}
            </div>
            <RecordControls section={section} title={detail.title} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
