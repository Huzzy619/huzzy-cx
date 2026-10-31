import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  ChevronRight,
  Clock3,
  Headphones,
  MoreHorizontal,
  Phone,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { MetricCard } from "@/components/metric-card";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const activity = [
  { name: "Mia Chen", initials: "MC", color: "peach", type: "Inbound call", detail: "Payment support · 4m 32s", time: "2 min ago", state: "Resolved" },
  { name: "Jordan Lee", initials: "JL", color: "blue", type: "AI handoff", detail: "Card services · 8m 10s", time: "6 min ago", state: "In review" },
  { name: "Sam Rivera", initials: "SR", color: "lavender", type: "Inbound call", detail: "Account access · 2m 48s", time: "12 min ago", state: "Resolved" },
  { name: "Taylor Brooks", initials: "TB", color: "green", type: "Callback", detail: "Payment support · 3m 16s", time: "18 min ago", state: "Resolved" },
];

const queue = [
  { name: "Payment support", icon: Phone, waiting: "03", status: "Healthy", tone: "healthy", agents: "8 / 10" },
  { name: "Card services", icon: Headphones, waiting: "07", status: "Watch", tone: "watch", agents: "6 / 8" },
  { name: "Account access", icon: Users, waiting: "02", status: "Healthy", tone: "healthy", agents: "5 / 6" },
];

const avatarTone: Record<string, string> = {
  peach: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  blue: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  lavender: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
};

export default function OverviewPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Good morning, Alex ✳"
        description="Automation resolution and escalations across your agentic CX operation."
        actions={
          <>
            <Button variant="outline" size="sm">
              <Clock3 size={15} /> Last 24 hours <ChevronRight size={14} />
            </Button>
            <Button variant="brand" size="sm" asChild>
              <Link href="/app/designer/voice-agents">
                <Plus size={16} /> New voice agent
              </Link>
            </Button>
          </>
        }
      />
      <p className="text-muted-foreground -mt-4 text-xs font-medium tracking-wide uppercase">
        Monday, October 12, 2026 · 10:42 AM GMT
      </p>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Operational metrics">
        <MetricCard label="Interactions today" value="1,284" trend="+12.8%" detail="vs. previous day" icon={Phone} />
        <MetricCard label="Avg. response time" value="00:42" trend="−08 sec" detail="vs. previous day" icon={Clock3} tone="green" />
        <MetricCard label="Agent resolution rate" value="68.4%" trend="+3.2%" detail="Completed without human" icon={Bot} tone="blue" />
        <MetricCard label="Escalation rate" value="18.2%" trend="−1.1%" detail="vs. previous day" icon={Users} tone="violet" />
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>Interaction volume</CardTitle>
              <CardDescription>Conversations across your operation</CardDescription>
            </div>
            <Button variant="ghost" size="icon-sm" aria-label="More options">
              <MoreHorizontal size={19} />
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-baseline gap-2">
              <strong className="text-2xl font-semibold">1,284</strong>
              <span className="text-muted-foreground text-sm">total interactions</span>
              <Badge variant="secondary" className="gap-1 text-brand">
                <ArrowUpRight size={14} /> 12.8%
              </Badge>
            </div>
            <div className="flex gap-3" aria-label="Illustrative interaction volume chart">
              <div className="text-muted-foreground flex flex-col justify-between py-1 text-[11px]">
                <span>300</span><span>200</span><span>100</span><span>0</span>
              </div>
              <div className="relative min-h-[175px] flex-1">
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                  <i className="border-border/60 border-t" /><i className="border-border/60 border-t" /><i className="border-border/60 border-t" /><i className="border-border/60 border-t" />
                </div>
                <svg viewBox="0 0 640 175" preserveAspectRatio="none" className="relative h-[175px] w-full" role="img" aria-label="Illustrative trend rising through the afternoon">
                  <defs>
                    <linearGradient id="areaGradient" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#f4764a" stopOpacity=".18" />
                      <stop offset="100%" stopColor="#f4764a" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d="M0 141 C34 136 46 132 64 132 S99 126 128 124 S158 135 192 112 S224 116 256 99 S287 109 320 89 S353 92 384 77 S415 87 448 62 S479 75 512 53 S543 69 576 39 S610 48 640 27 L640 175 L0 175Z" fill="url(#areaGradient)" />
                  <path d="M0 141 C34 136 46 132 64 132 S99 126 128 124 S158 135 192 112 S224 116 256 99 S287 109 320 89 S353 92 384 77 S415 87 448 62 S479 75 512 53 S543 69 576 39 S610 48 640 27" fill="none" stroke="#ed7852" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                  <circle cx="512" cy="53" r="5" fill="#fff" stroke="#ed7852" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                </svg>
                <div className="text-muted-foreground mt-1 flex justify-between text-[11px]">
                  <span>8 am</span><span>10 am</span><span>12 pm</span><span>2 pm</span><span>4 pm</span><span>6 pm</span>
                </div>
              </div>
            </div>
            <div className="text-muted-foreground flex flex-wrap gap-4 text-sm">
              <span className="inline-flex items-center gap-2"><i className="bg-brand size-2 rounded-full" /> Total interactions</span>
              <span className="inline-flex items-center gap-2"><i className="border-muted-foreground size-2 rounded-full border border-dashed" /> Previous day</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>Escalation queue health</CardTitle>
              <CardDescription className="inline-flex items-center gap-2">
                Human takeover only
                <Badge variant="secondary" className="gap-1.5 text-emerald-600">
                  <i className="size-1.5 rounded-full bg-emerald-500" /> LIVE
                </Badge>
              </CardDescription>
            </div>
            <Link className="text-brand inline-flex items-center gap-1 text-sm font-semibold hover:underline" href="/app/supervisor/queues">
              View queues <ArrowRight size={14} />
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-baseline gap-2">
              <strong className="text-2xl font-semibold">12</strong>
              <span className="text-muted-foreground text-sm">waiting across 3 escalation queues</span>
              <Badge variant="secondary" className="gap-1.5 text-emerald-600">
                <i className="size-1.5 rounded-full bg-emerald-500" /> Within target
              </Badge>
            </div>
            <div className="space-y-2">
              {queue.map(({ name, icon: Icon, waiting, status, tone, agents }) => (
                <div className="flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2.5" key={name}>
                  <span className="bg-brand/10 text-brand grid size-8 place-items-center rounded-lg">
                    <Icon size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{name}</span>
                    <small className="text-muted-foreground">{agents} humans available</small>
                  </span>
                  <strong className="tabular-nums">{waiting}</strong>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "gap-1.5",
                      tone === "healthy" ? "text-emerald-600" : "text-amber-600",
                    )}
                  >
                    <i className={cn("size-1.5 rounded-full", tone === "healthy" ? "bg-emerald-500" : "bg-amber-500")} />
                    {status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
          <CardFooter className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm">
            <span className="inline-flex items-center gap-2"><i className="size-1.5 rounded-full bg-emerald-500" /> 19 available</span>
            <span className="inline-flex items-center gap-2"><i className="bg-brand size-1.5 rounded-full" /> 4 in conversation</span>
            <Link className="text-brand inline-flex items-center gap-1 font-semibold hover:underline" href="/app/supervisor/queues">
              Queue details <ArrowRight size={13} />
            </Link>
          </CardFooter>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
        <Card className="overflow-hidden py-0">
          <CardHeader className="flex-row items-start justify-between space-y-0 pt-6">
            <div>
              <CardTitle>Recent interactions</CardTitle>
              <CardDescription>Agent completions and escalations</CardDescription>
            </div>
            <Link className="text-brand inline-flex items-center gap-1 text-sm font-semibold hover:underline" href="/app/workspace/omnichannel">
              Escalation desk <ArrowRight size={14} />
            </Link>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-6">Customer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {activity.map((item) => (
                  <TableRow key={item.name} className="group">
                    <TableCell className="px-6">
                      <Link href="/app/workspace/omnichannel" className="flex items-center gap-3">
                        <i className={cn("grid size-9 place-items-center rounded-full text-xs font-semibold", avatarTone[item.color])}>
                          {item.initials}
                        </i>
                        <span>
                          <b className="block font-medium">{item.name}</b>
                          <small className="text-muted-foreground">{item.detail}</small>
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className="text-muted-foreground inline-flex items-center gap-1.5">
                        {item.type === "AI handoff" ? <ArrowDownLeft size={14} /> : <Phone size={13} />}
                        {item.type}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{item.time}</TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn(
                          "gap-1.5",
                          item.state === "In review" ? "text-amber-600" : "text-emerald-600",
                        )}
                      >
                        <i className={cn("size-1.5 rounded-full", item.state === "In review" ? "bg-amber-500" : "bg-emerald-500")} />
                        {item.state}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <ChevronRight size={15} className="text-muted-foreground group-hover:text-foreground" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="bg-brand/5 border-brand/20">
          <CardContent className="space-y-5 pt-6">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
              <span className="bg-brand/15 text-brand grid size-8 place-items-center rounded-lg">
                <Sparkles size={16} />
              </span>
              <span>Your daily brief</span>
              <i className="bg-brand ml-auto size-1.5 animate-pulse rounded-full" />
            </div>
            <p className="text-lg leading-snug font-semibold">
              A few things to know<br />about today.
            </p>
            <div className="space-y-4">
              <div className="flex gap-3">
                <span className="text-brand font-mono text-sm font-semibold">01</span>
                <p className="text-sm leading-relaxed">
                  Card services is seeing a little more activity than usual. <b>Two agents are ready to help.</b>
                </p>
              </div>
              <div className="flex gap-3">
                <span className="text-brand font-mono text-sm font-semibold">02</span>
                <p className="text-sm leading-relaxed">
                  AI resolved <b>68% of routine questions</b> without a handoff this morning.
                </p>
              </div>
            </div>
            <div className="text-muted-foreground flex items-center justify-between border-t border-border/60 pt-4 text-xs">
              <span className="inline-flex items-center gap-1.5"><Check size={13} /> Generated from workspace activity</span>
              <Button variant="ghost" size="icon-xs" aria-label="More about daily brief">
                <MoreHorizontal size={17} />
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs">
        <span>Illustrative dashboard preview</span>
        <span className="inline-flex items-center gap-2">
          Last updated just now <i className="bg-brand size-1.5 rounded-full" />
        </span>
      </div>
    </div>
  );
}
