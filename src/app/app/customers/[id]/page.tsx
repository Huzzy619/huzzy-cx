import { ArrowLeft, ArrowRight, CalendarDays, ChevronRight, Clock3, FileText, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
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

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const name = id === "mia-chen" ? "Mia Chen" : "Jordan Lee";
  const initials = name === "Mia Chen" ? "MC" : "JL";

  return (
    <div className="space-y-6">
      <Link
        href="/app/customers"
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm"
      >
        <ArrowLeft size={14} /> Back to customers
      </Link>

      <PageHeader
        title={name}
        description="Customer since March 2021 · Reference •••• 2841"
        actions={
          <Button variant="outline" size="sm">
            <Phone size={14} /> Start interaction
          </Button>
        }
        className="items-center"
      />
      <div className="-mt-4 flex flex-wrap items-center gap-3">
        <span className="bg-brand/10 text-brand grid size-14 place-items-center rounded-full text-lg font-semibold">
          {initials}
        </span>
        <div className="space-y-1">
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            Customer record · Preview
          </p>
          <Badge variant="secondary" className="gap-1.5 text-emerald-600">
            <i className="size-1.5 rounded-full bg-emerald-500" /> Active
          </Badge>
        </div>
      </div>

      <div className="bg-sky-500/5 text-muted-foreground flex gap-3 rounded-xl border border-sky-500/20 px-4 py-3 text-sm">
        <ShieldCheck size={15} className="text-sky-600 shrink-0" />
        <span>Privacy-first preview: personal data is masked and all account information is illustrative.</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.8fr)]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle>Customer overview</CardTitle>
                <CardDescription>Information relevant to authorised support</CardDescription>
              </div>
              <Badge variant="secondary" className="gap-1">
                <ShieldCheck size={12} /> Preview
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  ["Preferred contact", "Phone"],
                  ["Contact window", "Weekdays · 09:00–17:00"],
                  ["Account reference", "•••• •••• 2841"],
                  ["Service segment", "Personal banking"],
                  ["Communication preference", "Clear, written follow-up"],
                  ["Support status", "No open escalation"],
                ].map(([label, value]) => (
                  <div key={label} className="space-y-1">
                    <small className="text-muted-foreground block text-xs">{label}</small>
                    <b className={label === "Support status" ? "font-medium text-emerald-600" : "font-medium"}>
                      {value}
                    </b>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle>Recent interactions</CardTitle>
                <CardDescription>Latest service conversations</CardDescription>
              </div>
              <Link className="text-brand inline-flex items-center gap-1 text-sm font-semibold hover:underline" href="/app/workspace/omnichannel">
                View inbox <ArrowRight size={14} />
              </Link>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { icon: Phone, title: "Payment date support", meta: "Inbound call · Alex Morgan · 04:32", status: "Reviewed", href: "/app/interactions/KX-2841" },
                { icon: FileText, title: "Payment schedule question", meta: "Secure message · Service team · Oct 02", status: "Resolved" },
                { icon: Phone, title: "Account information", meta: "Inbound call · Jamie Park · Sep 21", status: "Resolved" },
              ].map((item) => {
                const Icon = item.icon;
                const row = (
                  <div className="hover:bg-muted/40 flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2.5 transition-colors">
                    <span className="bg-brand/10 text-brand grid size-8 place-items-center rounded-lg">
                      <Icon size={14} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block font-medium">{item.title}</b>
                      <small className="text-muted-foreground">{item.meta}</small>
                    </span>
                    <Badge variant="secondary">{item.status}</Badge>
                    <ChevronRight size={15} className="text-muted-foreground" />
                  </div>
                );
                return item.href ? (
                  <Link href={item.href} key={item.title} aria-label="Open interaction">
                    {row}
                  </Link>
                ) : (
                  <div key={item.title}>{row}</div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle>Service notes</CardTitle>
                <CardDescription>Visible only to authorised team members</CardDescription>
              </div>
              <Badge variant="outline">2 notes</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { initials: "AM", name: "Alex Morgan", when: "Oct 02 · 11:22 AM", text: "Customer prefers a clear summary of available options before choosing next steps.", tone: "bg-brand/10 text-brand" },
                { initials: "JP", name: "Jamie Park", when: "Sep 21 · 03:08 PM", text: "Identity verified. Follow-up completed via requested channel.", tone: "bg-sky-500/10 text-sky-700" },
              ].map((note) => (
                <div className="flex gap-3" key={note.name}>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold ${note.tone}`}>
                    {note.initials}
                  </span>
                  <div>
                    <b className="font-medium">
                      {note.name}{" "}
                      <small className="text-muted-foreground font-normal">{note.when}</small>
                    </b>
                    <p className="text-muted-foreground mt-1 text-sm">{note.text}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Account context</CardTitle>
              <CardDescription>
                Masked, illustrative indicators to demonstrate how authorised context might be displayed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                ["Account standing", "In good order"],
                ["Open service requests", "1"],
                ["Upcoming schedule", "•• October"],
              ].map(([label, value]) => (
                <div className="flex items-center justify-between gap-3 text-sm" key={label}>
                  <span className="text-muted-foreground">{label}</span>
                  <b className="font-medium">{value}</b>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Important dates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-3">
                <CalendarDays size={15} className="text-brand mt-0.5 shrink-0" />
                <span>
                  <b className="block font-medium">Next scheduled payment</b>
                  <small className="text-muted-foreground">October 18 · date shown as illustration</small>
                </span>
              </div>
              <div className="flex gap-3">
                <Clock3 size={15} className="text-brand mt-0.5 shrink-0" />
                <span>
                  <b className="block font-medium">Last contact</b>
                  <small className="text-muted-foreground">Today · 10:34 AM</small>
                </span>
              </div>
            </CardContent>
          </Card>

          <Button variant="brand-outline" className="w-full" asChild>
            <Link href="/app/interactions/KX-2841">
              Open latest interaction <ArrowRight size={14} />
            </Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
